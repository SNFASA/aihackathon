import {NextRequest,NextResponse} from "next/server";
import {prisma} from "@/lib/prisma";
import {canAccessInspection,getRequestUser,hasSameOrigin} from "@/lib/auth";
export const runtime="nodejs";
export async function POST(request:NextRequest,context:{params:Promise<{id:string}>}) {
 const user=await getRequestUser(request);if(!user)return NextResponse.json({error:"Sign in required"},{status:401});
 if(!hasSameOrigin(request))return NextResponse.json({error:"Invalid origin"},{status:403});
 const {id}=await context.params;const item=await prisma.inspection.findUnique({where:{id},include:{findings:true}});
 if(!item||!canAccessInspection(user,item.createdById))return NextResponse.json({error:"Not found"},{status:404});
 if(item.status==="COMPLETED")return NextResponse.json({error:"Already completed"},{status:409});
 if(item.findings.some(f=>f.status!=="CONFIRMED"))return NextResponse.json({error:"Confirm or remove every draft note before completing"},{status:409});
 const updated=await prisma.inspection.update({where:{id},data:{status:"COMPLETED",completedAt:new Date()}});
 await prisma.auditEvent.create({data:{actorId:user.id,action:"inspection.completed",entityType:"Inspection",entityId:id}});
 return NextResponse.json({inspection:updated});
}