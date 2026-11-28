import { NextRequest,NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canAccessInspection,getRequestUser,hasSameOrigin } from "@/lib/auth";
export const runtime="nodejs";
export async function PATCH(request:NextRequest,context:{params:Promise<{id:string}>}) {
 const user=await getRequestUser(request);if(!user)return NextResponse.json({error:"Sign in required"},{status:401});
 if(!hasSameOrigin(request))return NextResponse.json({error:"Invalid origin"},{status:403});
 const {id}=await context.params;const finding=await prisma.finding.findUnique({where:{id},include:{inspection:true}});
 if(!finding||!canAccessInspection(user,finding.inspection.createdById))return NextResponse.json({error:"Not found"},{status:404});
 if(finding.status!=="DRAFT"||finding.inspection.status==="COMPLETED")return NextResponse.json({error:"Only active draft notes can be edited"},{status:409});
 let body:unknown;try{body=await request.json()}catch{return NextResponse.json({error:"Invalid JSON"},{status:400})}
 const text=body&&typeof body==="object"?(body as Record<string,unknown>).draftText:"";
 if(typeof text!=="string"||!text.trim()||text.length>3000)return NextResponse.json({error:"Note is required (3000 characters max)"},{status:400});
 const updated=await prisma.finding.update({where:{id},data:{draftText:text.trim()}});
 return NextResponse.json({finding:updated});
}
export async function DELETE(request:NextRequest,context:{params:Promise<{id:string}>}) {
 const user=await getRequestUser(request);if(!user)return NextResponse.json({error:"Sign in required"},{status:401});
 if(!hasSameOrigin(request))return NextResponse.json({error:"Invalid origin"},{status:403});
 const {id}=await context.params;const finding=await prisma.finding.findUnique({where:{id},include:{inspection:true}});
 if(!finding||!canAccessInspection(user,finding.inspection.createdById))return NextResponse.json({error:"Not found"},{status:404});
 if(finding.status!=="DRAFT"||finding.inspection.status==="COMPLETED")return NextResponse.json({error:"Only active draft notes can be deleted"},{status:409});
 await prisma.auditEvent.create({data:{actorId:user.id,action:"finding.deleted",entityType:"Finding",entityId:id}});
 await prisma.finding.delete({where:{id}});return NextResponse.json({ok:true});
}