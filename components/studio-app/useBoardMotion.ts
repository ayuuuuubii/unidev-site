"use client";

import {useGSAP} from "@gsap/react";
import gsap from "gsap";
import {useRef, type RefObject} from "react";

gsap.registerPlugin(useGSAP);

// Animate the actual mascot. Its fixed-size home stays in the chat and
// provides an untransformed origin even during a flight.
export function useBoardMotion(root:RefObject<HTMLDivElement|null>, activeId:string, replay:number, draft:boolean) {
  const last=useRef({x:0,y:0,scale:1});
  useGSAP(()=>{
    const el=root.current!;
    const actor=el.querySelector<HTMLElement>(".ws-actor")!;
    const home=actor.parentElement!;
    const board=el.querySelector(".st-board")!;
    const mm=gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)",()=>{
      const tour=draft && !activeId;
      if(!tour && !activeId && !last.current.x && !last.current.y)return;
      gsap.set(actor,{...last.current});
      const tl=gsap.timeline({paused:true});
      const travel=()=>{
        const h=home.getBoundingClientRect(), b=board.getBoundingClientRect();
        const dests=Array.from(el.querySelectorAll<HTMLElement>("[data-app-screen]"))
          .filter(n=>!activeId||n.dataset.appScreen===activeId)
          .map(n=>({n,r:n.getBoundingClientRect()}))
          .filter(({r})=>r.right>b.left+16 && r.left<b.right-16 && r.top>b.top+20 && r.top<b.bottom-75);
        const hop=(x:number,y:number,duration:number,scale:number)=>{
          const start=tl.duration();
          tl.to(actor,{x,duration,ease:"power1.inOut"},start)
            .to(actor,{y,scale,duration,ease:"power2.inOut"},start)
            .to(actor.firstElementChild,{y:-32,rotation:10,duration:duration*.5,ease:"power2.out"},start)
            .to(actor.firstElementChild,{y:0,rotation:0,duration:duration*.5,ease:"power2.in"},start+duration*.5);
        };
        dests.forEach(({n,r},i)=>{
          const x=gsap.utils.clamp(b.left+36,b.right-36,r.left+r.width*.5)-h.left-h.width*.5;
          const y=Math.max(b.top+51,r.top-49)-h.top-h.height*.5;
          hop(x,y,i ? .31 : .58,.86);
          if(tour) tl.fromTo(n,{y:10,opacity:.6},{y:0,opacity:1,duration:.32,clearProps:"transform,opacity"},"-=.09");
        });
        if(!activeId||!dests.length) hop(0,0,.57,1);
        tl.eventCallback("onUpdate",()=>{
          last.current={x:Number(gsap.getProperty(actor,"x")),y:Number(gsap.getProperty(actor,"y")),scale:Number(gsap.getProperty(actor,"scaleX"))};
        });
        tl.play(0);
      };
      // Wait until the initial fit transform is settled before measuring.
      const timer=gsap.delayedCall(tour && !replay ? .95 : activeId ? .22 : 0,travel);
      const reset=()=>{
        timer.kill();tl.kill();
        gsap.set([actor,actor.firstElementChild,...el.querySelectorAll("[data-app-screen]")],{clearProps:"transform,opacity"});
        last.current={x:0,y:0,scale:1};
      };
      board.addEventListener("pointerdown",reset,{once:true});
      board.addEventListener("wheel",reset,{once:true});
      window.addEventListener("resize",reset);
      return ()=>{
        if(matchMedia("(prefers-reduced-motion: reduce)").matches) last.current={x:0,y:0,scale:1};
        timer.kill();tl.kill();
        board.removeEventListener("pointerdown",reset);
        board.removeEventListener("wheel",reset);
        window.removeEventListener("resize",reset);
      };
    });
    return ()=>mm.revert();
  },{scope:root,dependencies:[activeId,draft,replay],revertOnUpdate:true});
}
