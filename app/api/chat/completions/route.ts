import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      error:
        "The generic chat proxy is disabled. Use the fixed-purpose evidence caption endpoint.",
    },
    { status: 404 },
  );
}

