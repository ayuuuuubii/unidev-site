"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Brand, Account } from "./Navigation";
import { Friend, Sky, Phone } from "./Scene";
import { launchStudio, refById, setReference } from "../studio-app/launch";
import { AttachMenu, AttachChip } from "../studio-app/AttachMenu";
import { RefChip } from "../studio-app/RefChip";
import { useAttachment } from "../studio-app/useAttachment";
import { useReference } from "../studio-app/useReference";
import { StudioPortal } from "../studio-app/StudioPortal";
import { DESIGNS } from "../studio-app/designs";
import "./showcase.css";

gsap.registerPlugin(useGSAP);

export function StartStudio() {
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const [picked, clear] = useReference();
  const [attachment, remove] = useAttachment();
  const [idea, setIdea] = useState("");
  const [hover, setHover] = useState(false);
  const [active, setActive] = useState(false);
  useGSAP(() => {
    const design = refById(new URLSearchParams(location.search).get("design"));
    if (design) setReference(design);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.timeline({defaults: {duration: .78, ease: "power3.out"}})
        .from(".ud-welcome .ud-friend", {scale: .55, rotate: -10, ease: "back.out(1.6)"})
        .from(".ud-welcome h1, .ud-compose, .ud-options", { y: 25, autoAlpha: 0, stagger: .06 }, .03);
      const mascot = root.current!.querySelector(".ud-welcome .ud-friend");
      const x = gsap.quickTo(mascot, "x", {duration: .6, ease: "power3.out"});
      const follow = (e: PointerEvent) => x((e.clientX / innerWidth - .5) * 55);
      window.addEventListener("pointermove", follow);
      return () => window.removeEventListener("pointermove", follow);
    }, root);
    return () => mm.revert();
  }, {scope: root});

  return <>
    <div className="ud ud-studio" ref={root}>
      <Sky />
      <header><Brand /><Link href="/account/projects">My projects</Link><Account /></header>
      <main className="ud-welcome">
        <div onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}>
          <Friend pose={hover ? "victory" : active ? "thinking" : (picked || attachment) ? "eureka" : "hello"} />
        </div>
        <h1>What are we building?</h1>
        <form className="ud-compose" onSubmit={e => {
          e.preventDefault();
          if (!idea.trim()) { input.current?.focus(); return; }
          launchStudio(idea.trim(), picked, e.currentTarget);
        }}>
          <textarea ref={input} aria-label="Describe your app" placeholder="Describe the app you want to build…"
            required maxLength={4000} value={idea} onChange={e => setIdea(e.target.value)}
            onFocus={() => setActive(true)} onBlur={() => setActive(false)}
            onKeyDown={e => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault(); e.currentTarget.form?.requestSubmit();
              }
            }} />
          <div className="ud-tools">
            <AttachMenu />
            {picked && <RefChip app={picked} onClear={clear} />}
            {attachment && <AttachChip a={attachment} onClear={remove} />}
            {!picked && !attachment && <span>Attach a reference</span>}
            <button type="submit" disabled={!idea.trim()} aria-label="Open design board"><ArrowUp /></button>
          </div>
        </form>
        <section className="ud-options" aria-label="Design references">
          <div><p>Start from a design</p><Link href="/designs">Browse all <ArrowUpRight size={16}/></Link></div>
          <div>{DESIGNS.map(d => <button key={d.app} aria-pressed={picked?.id === d.app} onClick={() => {
            setReference(refById(d.app)); input.current?.focus();
          }}><span className={"ud-swatch ud-" + d.app}><Phone slug={d.slug} /></span>{d.name}</button>)}</div>
        </section>
      </main>
    </div>
    <StudioPortal />
  </>;
}
