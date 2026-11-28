import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE = "shopcheck_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

export type SessionUser = {
  id: string;
  username: string;
  displayName: string;
  role: "ADMIN" | "OFFICER";
};

function tokenDigest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function normalizeUsername(value: string) {
  return value.trim().toLowerCase();
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await prisma.session.create({
    data: { userId, tokenHash: tokenDigest(token), expiresAt },
  });
  return { token, expiresAt };
}

async function resolveSession(token: string | undefined): Promise<SessionUser | null> {
  if (!token || token.length > 128) return null;
  const digest = tokenDigest(token);
  const session = await prisma.session.findUnique({
    where: { tokenHash: digest },
    select: {
      expiresAt: true,
      user: { select: { id: true, username: true, displayName: true, role: true } },
    },
  });
  if (!session) return null;
  if (session.expiresAt <= new Date()) {
    await prisma.session.deleteMany({ where: { tokenHash: digest } });
    return null;
  }
  return session.user;
}

function readCookie(header: string | null, name: string) {
  if (!header) return undefined;
  const value = header.split(";").map((part) => part.trim()).find((part) => part.startsWith(name + "="));
  return value ? decodeURIComponent(value.slice(name.length + 1)) : undefined;
}

export async function getRequestUser(request: NextRequest | Request) {
  return resolveSession(readCookie(request.headers.get("cookie"), SESSION_COOKIE));
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  return resolveSession(cookieStore.get(SESSION_COOKIE)?.value);
}

export async function deleteSessionFromRequest(request: NextRequest | Request) {
  const token = readCookie(request.headers.get("cookie"), SESSION_COOKIE);
  if (!token) return;
  await prisma.session.deleteMany({ where: { tokenHash: tokenDigest(token) } });
}

export function hasSameOrigin(request: NextRequest | Request) {
  const incomingOrigin = request.headers.get("origin");
  const requestUrl = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || request.headers.get("host");
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const protocol = forwardedProto || requestUrl.protocol.slice(0, -1);
  let expectedOrigin: string;
  try {
    expectedOrigin = host
      ? new URL(protocol + "://" + host).origin
      : requestUrl.origin;
    if (incomingOrigin) {
      const matches = new URL(incomingOrigin).origin === expectedOrigin;
      return matches;
    }
    const referer = request.headers.get("referer");
    if (referer) return new URL(referer).origin === expectedOrigin;
    const fetchSite = request.headers.get("sec-fetch-site");
    if (fetchSite !== "same-origin" && process.env.NODE_ENV !== "production") console.warn("[origin-check] missing Origin", { host, forwardedHost, forwardedProto, requestOrigin: requestUrl.origin, fetchSite });
    return fetchSite === "same-origin";
  } catch (error) {
    return false;
  }
}

export function canAccessInspection(user: SessionUser, createdById: string | null) {
  return user.role === "ADMIN" || createdById === user.id;
}

export function authCookieOptions(expiresAt?: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    expires: expiresAt,
  };
}
