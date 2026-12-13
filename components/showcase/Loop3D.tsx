"use client";

import { useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import type { LoopState } from "../studio-app/Loop";
import { loopModel, resting, type Pose } from "./loopModel";

gsap.registerPlugin(useGSAP);
const moves = ["Backflip", "Double spin", "Laptop kickflip", "Barrel roll"] as const;
const tau = Math.PI * 2;

function stunt(p: Pose, index: number) {
  const tl = gsap.timeline({ defaults: { ease: "power2.out" } });
  // Compress, launch, turn at the apex, absorb the landing.
  tl.to(p,{stretch:.8,roll:-.12,duration:.16,ease:"power2.in"})
    .to(p,{stretch:1.04,roll:0,cheer:1,duration:.13})
    .to(p,{lift:index===2?1.8:3.85,duration:.42},.16)
    .to(p,{lift:0,duration:.42,ease:"power2.in"},.58)
    .to(p,{stretch:.83,cheer:0,duration:.1},.98)
    .to(p,{stretch:1,duration:.45,ease:"elastic.out(1,.48)"},1.08)
    .to(p,{burst:1,duration:.61,ease:"none"},.89);
  const turn = {duration:.79,ease:"power1.inOut"};
  if (index===0) tl.to(p,{pitch:tau,...turn},.19);
  if (index===1) tl.to(p,{yaw:tau*2,...turn},.19)
    .to(p,{roll:.3,duration:.34,yoyo:true,repeat:1},.29);
  if (index===2) tl.to(p,{toss:1,duration:.44},.13)
    .to(p,{toss:0,duration:.44,ease:"power2.in"},.57)
    .to(p,{lid:-tau,...turn},.16);
  if (index===3) tl.to(p,{roll:-tau,duration:.71,ease:"power1.inOut"},.29)
    .to(p,{shades:1,duration:.18,ease:"back.out(1.6)"},.77)
    .to(p,{shades:0,duration:.19},1.7);
  return tl;
}

export type FriendPose = LoopState | "look" | "cover" | "peek" | "approve";
export function Friend({pose, curtain=false}: {pose: FriendPose; curtain?: boolean}) {
  const root = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const interact = useRef<{play:()=>void; greet:()=>void; update:(pose:FriendPose)=>void} | null>(null);
  useGSAP(() => {
    const node = root.current!, surface = canvas.current!;
    const ctx = surface.getContext("2d");
    if (!ctx) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const small = navigator.hardwareConcurrency<=4 || innerWidth<700;
    const size = small ? 240 : 336;
    surface.width = surface.height = size;
    const draw = loopModel(ctx,size);
    const action = {...resting}, state = {...resting};
    let current: FriendPose = "hello";
    let move = 0, queued = false, visible = false, last = 0, clock = 0;
    let active: gsap.core.Timeline | undefined;
    let wave: gsap.core.Timeline | undefined;
    let reaction: gsap.core.Tween | undefined;
    let targetX = 0, targetY = 0;
    const paint = () => {
      draw({...action, gazeX:current==="look"?1:state.gazeX, gazeY:current==="look" ? .16:state.gazeY,
        cover:state.cover, peek:state.peek, approve:state.approve,
        wave:state.wave*(1-action.cheer), think:state.think*(1-action.cheer),
        code:state.code*(1-action.cheer), cheer:Math.max(state.cheer,action.cheer),
        wink:state.wink, shades:Math.abs(state.shades-action.shades)},clock);
      node.dataset.ready = "true";
    };
    function tick(time: number) {
      if (time-last < 1/(active ? (small?36:60) : (small?21:30))-.002) return;
      const dt = Math.min(.09,time-last);
      last = time;
      clock += dt;
      const blend = 1-Math.exp(-dt*9);
      state.gazeX += (targetX-state.gazeX)*blend;
      state.gazeY += (targetY-state.gazeY)*blend;
      paint();
    }
    function play() {
      if (reduce.matches) {
        action.shades = 1-action.shades;
        paint();
        return;
      }
      if (active) { queued=true; return; }
      node.dataset.move = moves[move];
      active = stunt(action,move);
      move = (move+1)%moves.length;
      active.eventCallback("onComplete",() => {
        active = undefined;
        Object.assign(action,resting);
        delete node.dataset.move;
        if (queued) { queued=false; play(); }
      });
    }
    function greet() {
      if (reduce.matches || active || wave?.isActive()) return;
      wave = gsap.timeline().to(state,{wave:1,duration:.13})
        .to(state,{wave:-1,duration:.19,repeat:3,yoyo:true,ease:"sine.inOut"})
        .to(state,{wave:0,duration:.18});
    }
    function update(next: FriendPose, instant=false) {
      current = next;
      const pose = {cover:+(next==="cover"||next==="peek"),peek:+(next==="peek"),approve:+(next==="approve"),wink:+(next==="bug"||next==="sleep"),think:+(next==="thinking"||next==="bug"||next==="sleep"),code:+(next==="coding"),
        cheer:+(next==="victory"||next==="eureka"),shades:+(next==="cool")};
      reaction?.kill();
      if (instant || reduce.matches || !visible) { Object.assign(state,pose); paint(); }
      else {
        reaction=gsap.to(state,{...pose,duration:.34,ease:"power2.out"});
        if (next==="hello" || next==="victory") greet();
        if (next==="victory" && node.closest(".st-workspace,.ua") && !active) { move=0; play(); }
      }
    }
    function track(event: PointerEvent) {
      if (!visible || reduce.matches || event.pointerType==="touch") return;
      const rect = node.getBoundingClientRect();
      targetX = gsap.utils.clamp(-1,1,(event.clientX-rect.left-rect.width*.5)/230);
      targetY = gsap.utils.clamp(-1,1,(event.clientY-rect.top-rect.height*.5)/180);
    }
    function resetGaze() { targetX=targetY=0; }
    function sync() {
      gsap.ticker.remove(tick);
      active?.kill(); wave?.kill(); reaction?.kill();
      active=wave=undefined;
      queued=false;
      delete node.dataset.move;
      resetGaze();
      Object.assign(action,resting);
      Object.assign(state,resting);
      const animate = visible && !document.hidden && !reduce.matches;
      update(current,true);
      if (animate) {
        last=gsap.ticker.time;
        gsap.ticker.add(tick);
        greet();
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (visible===entry.isIntersecting) return;
      visible=entry.isIntersecting;
      sync();
    });
    function launch() {
      visible=true;
      sync();
      // Finish the welcome before the 560 ms navigation deadline.
      if (!reduce.matches) active=gsap.timeline()
        .to(action,{lift:1.75,duration:.19,ease:"power2.out"})
        .to(action,{lift:0,duration:.25,ease:"bounce.out"})
        .to(action,{burst:1,duration:.45,ease:"none"},.08);
    }
    function land() { visible=false; sync(); }
    const curtainNode = node.parentElement!;
    if (curtain) {
      curtainNode.addEventListener("loop-launch",launch);
      curtainNode.addEventListener("loop-land",land);
    } else {
      observer.observe(node);
      window.addEventListener("pointermove",track);
      document.documentElement.addEventListener("pointerleave",resetGaze);
    }
    reduce.addEventListener("change",sync);
    document.addEventListener("visibilitychange",sync);
    interact.current={play,greet,update};
    return () => {
      observer.disconnect();
      gsap.ticker.remove(tick);
      active?.kill(); wave?.kill(); reaction?.kill();
      reduce.removeEventListener("change",sync);
      document.removeEventListener("visibilitychange",sync);
      curtainNode.removeEventListener("loop-launch",launch);
      curtainNode.removeEventListener("loop-land",land);
      window.removeEventListener("pointermove",track);
      document.documentElement.removeEventListener("pointerleave",resetGaze);
    };
  },{scope:root});
  useGSAP(()=>{ interact.current?.update(pose); },{dependencies:[pose],scope:root});
  const still = ["look","cover","peek","approve"].includes(pose) ? "hello" : pose;
  const figure = <span className="ud-friend" ref={root} aria-hidden="true">
    <Image unoptimized width="220" height="220" src={`/studio/loop/loop-${still}-still.webp`} alt="" />
    <canvas ref={canvas} />
  </span>;
  return curtain ? figure : <button type="button" className="ud-play" aria-label="Play a trick with LOOP"
    title="Tap LOOP for a trick" onPointerEnter={()=>interact.current?.greet()}
    onClick={()=>interact.current?.play()}>{figure}</button>;
}
