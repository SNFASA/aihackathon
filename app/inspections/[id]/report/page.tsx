import {redirect,notFound} from "next/navigation";
import {getCurrentUser,canAccessInspection} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import PrintReport from "@/components/shopcheck/PrintReport";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{id:string}>}){const user=await getCurrentUser();if(!user)redirect("/login");const{id}=await params;const item=await prisma.inspection.findUnique({where:{id},include:{findings:{include:{evidence:true},orderBy:{capturedAt:"asc"}},evidence:{where:{findingId:null}}}});if(!item||!canAccessInspection(user,item.createdById))notFound();return <PrintReport inspection={JSON.parse(JSON.stringify(item))}/>}