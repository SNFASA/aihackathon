import {redirect} from "next/navigation";
import {getCurrentUser} from "@/lib/auth";
import InspectionDashboard from "@/components/shopcheck/InspectionDashboard";
export const dynamic="force-dynamic";
export default async function Home(){const user=await getCurrentUser();if(!user)redirect("/login");return <InspectionDashboard user={user}/>}