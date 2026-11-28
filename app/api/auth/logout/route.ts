import { NextRequest, NextResponse } from "next/server";
import { authCookieOptions, deleteSessionFromRequest, hasSameOrigin } from "@/lib/auth";

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ error: "Same-origin request required" }, { status: 403 });
  }
  await deleteSessionFromRequest(request);
  const response = NextResponse.json({ success: true });
  response.cookies.set("shopcheck_session", "", { ...authCookieOptions(), maxAge: 0 });
  return response;
}
