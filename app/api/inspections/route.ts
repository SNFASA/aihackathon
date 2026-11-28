import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

function localDemoEnabled() {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.SHOPCHECK_LOCAL_DEMO_ENABLED === "true"
  );
}

export async function GET() {
  if (!localDemoEnabled()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const inspections = await prisma.inspection.findMany({
      orderBy: { visitAt: "desc" },
      take: 50,
      include: {
        _count: {
          select: { findings: true, evidence: true },
        },
      },
    });

    return NextResponse.json({ inspections });
  } catch {
    return NextResponse.json(
      { error: "Could not load inspections" },
      { status: 503 },
    );
  }
}

export async function POST(request: NextRequest) {
  if (!localDemoEnabled()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).some(
      (key) => !["shopName", "shopReference", "location"].includes(key),
    )
  ) {
    return NextResponse.json(
      { error: "Invalid inspection fields" },
      { status: 400 },
    );
  }

  const input = body as Record<string, unknown>;
  const shopName =
    typeof input.shopName === "string" ? input.shopName.trim() : "";

  if (shopName.length < 1 || shopName.length > 160) {
    return NextResponse.json(
      { error: "shopName must be between 1 and 160 characters" },
      { status: 400 },
    );
  }

  const shopReference =
    typeof input.shopReference === "string"
      ? input.shopReference.trim().slice(0, 80) || null
      : null;
  const location =
    typeof input.location === "string"
      ? input.location.trim().slice(0, 240) || null
      : null;

  try {
    const inspection = await prisma.inspection.create({
      data: { shopName, shopReference, location },
    });

    return NextResponse.json({ inspection }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Could not save inspection" },
      { status: 503 },
    );
  }
}

