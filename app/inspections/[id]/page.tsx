import {redirect,notFound} from "next/navigation";
import {getCurrentUser,canAccessInspection} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import InspectionWorkspace from "@/components/shopcheck/InspectionWorkspace";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{id:string}>}){const user=await getCurrentUser();if(!user)redirect("/login");const{id}=await params;const item=await prisma.inspection.findUnique({where:{id},select:{createdById:true}});if(!item||!canAccessInspection(user,item.createdById))notFound();return <InspectionWorkspace id={id} user={user}/>}