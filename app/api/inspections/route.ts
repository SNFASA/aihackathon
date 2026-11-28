import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRequestUser, hasSameOrigin } from "@/lib/auth";

export const runtime = "nodejs";
const enabled = () => process.env.NODE_ENV !== "production" && process.env.SHOPCHECK_LOCAL_DEMO_ENABLED === "true";

export async function GET(request: NextRequest) {
  if (!enabled()) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const user = await getRequestUser(request);
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  try {
    const inspections = await prisma.inspection.findMany({
      where: user.role === "ADMIN" ? {} : { createdById: user.id },
      orderBy: { visitAt: "desc" }, take: 50,
      include: { _count: { select: { findings: true, evidence: true } } },
    });
    return NextResponse.json({ inspections });
  } catch { return NextResponse.json({ error: "Could not load inspections" }, { status: 503 }); }
}

export async function POST(request: NextRequest) {
  if (!enabled()) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const user = await getRequestUser(request);
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!hasSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const input = body as Record<string, unknown>;
  if (Object.keys(input).some(k => !["shopName", "shopReference", "location", "visitAt"].includes(k))) return NextResponse.json({ error: "Unexpected fields" }, { status: 400 });
  const shopName = typeof input.shopName === "string" ? input.shopName.trim() : "";
  if (!shopName || shopName.length > 160) return NextResponse.json({ error: "Shop name is required (160 characters max)" }, { status: 400 });
  const visitAt = typeof input.visitAt === "string" ? new Date(input.visitAt) : new Date();
  if (Number.isNaN(visitAt.getTime())) return NextResponse.json({ error: "Invalid visit time" }, { status: 400 });
  try {
    const inspection = await prisma.inspection.create({ data: {
      shopName, visitAt, createdById: user.id,
      shopReference: typeof input.shopReference === "string" ? input.shopReference.trim().slice(0, 80) || null : null,
      location: typeof input.location === "string" ? input.location.trim().slice(0, 240) || null : null,
    } });
    await prisma.auditEvent.create({ data: { actorId: user.id, action: "inspection.created", entityType: "Inspection", entityId: inspection.id } });
    return NextResponse.json({ inspection }, { status: 201 });
  } catch { return NextResponse.json({ error: "Could not save inspection" }, { status: 503 }); }
}