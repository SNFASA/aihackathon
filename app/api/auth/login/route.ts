import { NextRequest, NextResponse } from "next/server";
import { authCookieOptions, createSession, hasSameOrigin, normalizeUsername } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";

export const runtime = "nodejs";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 8;
const failures = new Map<string, { count: number; since: number }>();

function isBlocked(key: string) {
  const entry = failures.get(key);
  if (!entry) return false;
  if (Date.now() - entry.since > WINDOW_MS) {
    failures.delete(key);
    return false;
  }
  return entry.count >= MAX_FAILURES;
}

function recordFailure(key: string) {
  const now = Date.now();
  const entry = failures.get(key);
  if (!entry || now - entry.since > WINDOW_MS) failures.set(key, { count: 1, since: now });
  else entry.count += 1;
}

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ error: "Same-origin request required" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid login request" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid login request" }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  if (Object.keys(input).some((key) => key !== "username" && key !== "password")) {
    return NextResponse.json({ error: "Invalid login request" }, { status: 400 });
  }
  const username = typeof input.username === "string" ? normalizeUsername(input.username) : "";
  const password = typeof input.password === "string" ? input.password : "";
  if (!username || password.length < 1 || password.length > 256) {
    return NextResponse.json({ error: "Invalid username or password" }, { status: 400 });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const key = ip + ":" + username;
  if (isBlocked(key)) {
    return NextResponse.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
  }

  try {
    const user = await prisma.user.findUnique({ where: { username } });
    const valid = user ? await verifyPassword(password, user.passwordHash) : false;
    if (!user || !valid) {
      recordFailure(key);
      return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
    }

    failures.delete(key);
    const session = await createSession(user.id);
    const response = NextResponse.json({
      user: { id: user.id, username: user.username, displayName: user.displayName, role: user.role },
    });
    response.cookies.set("shopcheck_session", session.token, authCookieOptions(session.expiresAt));
    return response;
  } catch {
    return NextResponse.json({ error: "Sign in is temporarily unavailable" }, { status: 503 });
  }
}
