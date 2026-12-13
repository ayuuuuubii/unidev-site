"use client";

import { Suspense, useState, useRef, useEffect, createContext, useContext, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Friend, type FriendPose } from "../showcase/Loop3D";

gsap.registerPlugin(useGSAP);
const Reactions = createContext<(pose:FriendPose)=>void>(()=>{});
export const useReaction=()=>useContext(Reactions);

function Back() {
  const next=useSearchParams().get("next");
  const board=next==="/studio/new";
  return <Link className="ua-back" href={board?"/studio/new":"/studio"}>
    <ArrowLeft size={16}/> {board?"Back to project":"Back to Studio"}
  </Link>;
}

// Only react to the field type and the visibility switch. Never read credentials.
function respond(input:EventTarget) : FriendPose {
  if(!(input instanceof HTMLInputElement)) return "hello";
  if(input.name==="name") return "look";
  if(input.name==="email") return "coding";
  if(input.name==="password"||input.name==="confirm") return input.type==="password"?"cover":"peek";
  if(input.name==="terms"&&input.checked) return "approve";
  return "hello";
}

export function AuthStage({children}:{children:ReactNode}) {
  const [pose,setPose]=useState<FriendPose>("hello");
  const root=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    // Reset the pose when the form route changes, keeping the scenery in place.
    const host=root.current!.querySelector(".ua-main")!;
    const observer=new MutationObserver(records=>{
      if(records.some(r=>Array.from(r.addedNodes).some(n=>n instanceof Element&&n.matches(".ua-form")))) setPose("hello");
    });
    observer.observe(host,{childList:true});
    return ()=>observer.disconnect();
  },[]);
  useGSAP(()=>{
    const mm=gsap.matchMedia();
    let from:number[]|undefined;
    try {
      const key="unidev:loop-entry";
      const entry=sessionStorage.getItem(key);
      sessionStorage.removeItem(key);
      if(entry){
        const [x,y,t]=JSON.parse(entry);
        if(Date.now()-t<15000 && Number.isFinite(x+y)) from=[x,y];
      }
    } catch {}
    mm.add("(prefers-reduced-motion:no-preference)",()=>{
      const actor=root.current!.querySelector<HTMLElement>(".ua-actor")!;
      const box=actor.getBoundingClientRect();
      const dx=from?from[0]*innerWidth-box.left-box.width/2:0;
      const dy=from?from[1]*innerHeight-box.top-box.height/2:30;
      gsap.timeline({defaults:{ease:"power3.out"}})
        .from(actor,{x:dx,y:dy,scale:from ? .3 : .78,rotation:-9,duration:.85,ease:"back.out(1.45)"})
        .from(".ua-line",{y:14,opacity:0,stagger:.07,duration:.56},.23);
    },root);
    return ()=>mm.revert();
  },{scope:root});
  return <Reactions.Provider value={setPose}>
    <div ref={root} className="ua">
      <Link href="/" className="ua-brand" aria-label="uniDev Studio home">
        <Image src="/home/logo.png" width={26} height={26} alt="" unoptimized/>uniDev Studio
      </Link>
      <Suspense fallback={null}><Back/></Suspense>
      <aside className="ua-scene" aria-label="LOOP, your Studio companion">
        <div className="ua-composition">
          <div className="ua-actor"><Friend pose={pose}/></div>
          <p><span className="ua-line">Your ideas.</span><span className="ua-line">Ready to build.</span></p>
        </div>
      </aside>
      <div className="ua-main"
        onFocusCapture={e=>{if(e.target instanceof HTMLInputElement)setPose(respond(e.target));}}
        onChangeCapture={e=>setPose(respond(e.target))}
        onInvalidCapture={()=>setPose("bug")}
        onSubmitCapture={()=>setPose("coding")}>
        {children}
      </div>
    </div>
  </Reactions.Provider>;
}
