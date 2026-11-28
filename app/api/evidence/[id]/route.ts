import {NextRequest,NextResponse} from "next/server";
import {prisma} from "@/lib/prisma";
import {canAccessInspection,getRequestUser,hasSameOrigin} from "@/lib/auth";
import {deleteEvidenceObject,getEvidenceObject} from "@/lib/object-storage";
export const runtime="nodejs";
export async function GET(request:NextRequest,context:{params:Promise<{id:string}>}) {
 const user=await getRequestUser(request);if(!user)return NextResponse.json({error:"Sign in required"},{status:401});
 const {id}=await context.params;const item=await prisma.evidence.findUnique({where:{id},include:{inspection:true}});
 if(!item||!canAccessInspection(user,item.inspection.createdById))return NextResponse.json({error:"Not found"},{status:404});
 try{const object=await getEvidenceObject(item.objectKey);if(!object.Body)return NextResponse.json({error:"Photo unavailable"},{status:404});const source=await object.Body.transformToByteArray();const body=new ArrayBuffer(source.byteLength);new Uint8Array(body).set(source);return new NextResponse(body,{headers:{"Content-Type":item.mimeType,"Content-Length":String(item.byteSize),"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})}catch{return NextResponse.json({error:"Photo unavailable"},{status:503})}
}
export async function DELETE(request:NextRequest,context:{params:Promise<{id:string}>}) {
 const user=await getRequestUser(request);if(!user)return NextResponse.json({error:"Sign in required"},{status:401});
 if(!hasSameOrigin(request))return NextResponse.json({error:"Invalid origin"},{status:403});
 const {id}=await context.params;const item=await prisma.evidence.findUnique({where:{id},include:{inspection:true}});
 if(!item||!canAccessInspection(user,item.inspection.createdById))return NextResponse.json({error:"Not found"},{status:404});
 if(item.inspection.status==="COMPLETED")return NextResponse.json({error:"Inspection is complete"},{status:409});
 await deleteEvidenceObject(item.objectKey);await prisma.evidence.delete({where:{id}});
 await prisma.auditEvent.create({data:{actorId:user.id,action:"evidence.deleted",entityType:"Evidence",entityId:id}});
 return NextResponse.json({ok:true});
}