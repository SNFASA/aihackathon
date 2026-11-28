import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canAccessInspection, getRequestUser } from "@/lib/auth";
export const runtime = "nodejs";
export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
 const user = await getRequestUser(request); if (!user) return NextResponse.json({error:"Sign in required"},{status:401});
 const {id}=await context.params;
 const inspection=await prisma.inspection.findUnique({where:{id},include:{findings:{orderBy:{capturedAt:"asc"},include:{evidence:{orderBy:{capturedAt:"asc"}}}},evidence:{where:{findingId:null},orderBy:{capturedAt:"asc"}}}});
 if(!inspection || !canAccessInspection(user,inspection.createdById)) return NextResponse.json({error:"Not found"},{status:404});
 return NextResponse.json({inspection});
}