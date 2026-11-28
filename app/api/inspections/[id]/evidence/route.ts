import {createHash,randomUUID} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import {prisma} from "@/lib/prisma";
import {canAccessInspection,getRequestUser,hasSameOrigin} from "@/lib/auth";
import {putEvidenceObject,deleteEvidenceObject} from "@/lib/object-storage";
export const runtime="nodejs";
const types=["image/jpeg","image/png","image/webp"];
function validImage(b:Buffer,type:string){if(type==="image/jpeg")return b.length>3&&b[0]===255&&b[1]===216&&b.at(-2)===255&&b.at(-1)===217;if(type==="image/png")return b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));if(type==="image/webp")return b.toString("ascii",0,4)==="RIFF"&&b.toString("ascii",8,12)==="WEBP";return false}
export async function POST(request:NextRequest,context:{params:Promise<{id:string}>}) {
 const user=await getRequestUser(request);if(!user)return NextResponse.json({error:"Sign in required"},{status:401});
 if(!hasSameOrigin(request))return NextResponse.json({error:"Invalid origin"},{status:403});
 const {id}=await context.params;const inspection=await prisma.inspection.findUnique({where:{id}});
 if(!inspection||!canAccessInspection(user,inspection.createdById))return NextResponse.json({error:"Not found"},{status:404});
 if(inspection.status==="COMPLETED")return NextResponse.json({error:"Inspection is complete"},{status:409});
 const form=await request.formData();const file=form.get("file");const findingId=form.get("findingId");
 if(!(file instanceof File)||file.size<1||file.size>8*1024*1024||!types.includes(file.type))return NextResponse.json({error:"Choose a JPEG, PNG, or WebP photo under 8 MB"},{status:400});
 if(findingId!==null&&typeof findingId!=="string")return NextResponse.json({error:"Invalid finding"},{status:400});
 if(typeof findingId==="string"){const f=await prisma.finding.findFirst({where:{id:findingId,inspectionId:id}});if(!f)return NextResponse.json({error:"Finding not found"},{status:404})}
 const bytes=Buffer.from(await file.arrayBuffer());if(!validImage(bytes,file.type))return NextResponse.json({error:"Photo content does not match its image type"},{status:400});
 const objectKey=id+"/"+randomUUID();await putEvidenceObject(objectKey,bytes,file.type);
 try{
  const evidence=await prisma.evidence.create({data:{inspectionId:id,findingId:typeof findingId==="string"?findingId:null,objectKey,mimeType:file.type,byteSize:bytes.length,checksum:createHash("sha256").update(bytes).digest("hex")}});
  await prisma.auditEvent.create({data:{actorId:user.id,action:"evidence.uploaded",entityType:"Evidence",entityId:evidence.id}});
  return NextResponse.json({evidence}, {status:201});
 }catch{await deleteEvidenceObject(objectKey).catch(()=>{});return NextResponse.json({error:"Could not save photo metadata"},{status:503})}
}