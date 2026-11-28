import { NextRequest, NextResponse } from "next/server";
import { FindingCategory } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { canAccessInspection, getRequestUser, hasSameOrigin } from "@/lib/auth";
export const runtime = "nodejs";
export async function POST(request:NextRequest, context:{params:Promise<{id:string}>}) {
 const user=await getRequestUser(request); if(!user)return NextResponse.json({error:"Sign in required"},{status:401});
 if(!hasSameOrigin(request))return NextResponse.json({error:"Invalid origin"},{status:403});
 const {id}=await context.params; const inspection=await prisma.inspection.findUnique({where:{id}});
 if(!inspection||!canAccessInspection(user,inspection.createdById))return NextResponse.json({error:"Not found"},{status:404});
 if(inspection.status==="COMPLETED")return NextResponse.json({error:"Inspection is complete"},{status:409});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Invalid JSON"},{status:400})}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Invalid input"},{status:400});
 const input=body as Record<string,unknown>; const allowed=Object.values(FindingCategory);
 const category=typeof input.category==="string"?input.category:"OTHER"; const text=typeof input.draftText==="string"?input.draftText.trim():"";
 if(!allowed.includes(category as FindingCategory)||!text||text.length>3000)return NextResponse.json({error:"Select a category and enter a note (3000 characters max)"},{status:400});
 const finding=await prisma.finding.create({data:{inspectionId:id,authorId:user.id,category:category as FindingCategory,draftText:text,rawTranscript:typeof input.rawTranscript==="string"?input.rawTranscript.slice(0,3000):null}});
 await prisma.auditEvent.create({data:{actorId:user.id,action:"finding.created",entityType:"Finding",entityId:finding.id}});
 return NextResponse.json({finding}, {status:201});
}