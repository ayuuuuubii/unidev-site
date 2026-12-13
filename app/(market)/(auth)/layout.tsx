import { Geist } from "next/font/google";
import { AuthStage } from "@/components/market/AuthStage";
import "@/components/market/auth.css";

const geist=Geist({subsets:["latin"], display:"swap"});

// Keep the stage mounted while the sign-in, registration and recovery forms change.
export default function AuthLayout({children}:{children:React.ReactNode}) {
  return <div className={geist.className}><AuthStage>{children}</AuthStage></div>;
}
