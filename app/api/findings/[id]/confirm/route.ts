import { NextRequest,NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canAccessInspection,getRequestUser,hasSameOrigin } from "@/lib/auth";
export const runtime="nodejs";
export async function POST(request:NextRequest,context:{params:Promise<{id:string}>}) {
 const user=await getRequestUser(request);if(!user)return NextResponse.json({error:"Sign in required"},{status:401});
 if(!hasSameOrigin(request))return NextResponse.json({error:"Invalid origin"},{status:403});
 const {id}=await context.params;const finding=await prisma.finding.findUnique({where:{id},include:{inspection:true}});
 if(!finding||!canAccessInspection(user,finding.inspection.createdById))return NextResponse.json({error:"Not found"},{status:404});
 if(finding.inspection.status==="COMPLETED")return NextResponse.json({error:"Inspection is complete"},{status:409});
 let body:unknown={};try{body=await request.json()}catch{}
 const text=body&&typeof body==="object"?(body as Record<string,unknown>).confirmedText:finding.draftText;
 if(typeof text!=="string"||!text.trim()||text.length>3000)return NextResponse.json({error:"Confirmed note is required"},{status:400});
 const updated=await prisma.finding.update({where:{id},data:{confirmedText:text.trim(),status:"CONFIRMED",confirmedAt:new Date()}});
 await prisma.auditEvent.create({data:{actorId:user.id,action:"finding.confirmed",entityType:"Finding",entityId:id}});
 return NextResponse.json({finding:updated});
}