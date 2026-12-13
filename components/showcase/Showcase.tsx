"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, ArrowRight, Plus } from "lucide-react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { DESIGNS } from "../studio-app/designs";
import type { LoopState } from "../studio-app/Loop";
import { safeHref } from "../home/doc";
import { Friend, Phone, Sky } from "./Scene";
import { Brand, Enter, Navigation } from "./Navigation";
import "./showcase.css";

gsap.registerPlugin(useGSAP, ScrollTrigger, ScrollSmoother);

const slides = ["bank", "vela", "kora", "food"].map(id => DESIGNS.find(d => d.app === id)!);
const poses: LoopState[] = ["hello", "thinking", "coding", "victory"];

function ShowcaseHero() {
  const [index, setIndex] = useState(0);
  const scope = useRef<HTMLElement>(null);
  const start = useRef({ x: 0, y: 0 });
  const current = slides[index];
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.timeline({ defaults: { ease: "power4.out" } })
        .from(".ud-angle", { yPercent: 43, rotation: -12, scale: .82, autoAlpha: 0, duration: 1.12, stagger: .08 })
        .from(".ud-caption", { y: 14, autoAlpha: 0, duration: .45 }, .2);
    }, scope);
    return () => mm.revert();
  }, {scope, dependencies: [index], revertOnUpdate: true});
  const move = (delta: number) => setIndex(i => gsap.utils.wrap(0, slides.length, i + delta));
  return <section ref={scope} className={"ud-hero ud-" + current.app} aria-label="Featured apps" aria-roledescription="carousel"
    onKeyDown={e => { if (e.key === "ArrowRight") move(1); if (e.key === "ArrowLeft") move(-1); }}
    onTouchStart={e => { start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
    onTouchEnd={e => {
      const touch = e.changedTouches[0];
      const dx = touch.clientX - start.current.x;
      if (Math.abs(dx) > Math.max(65, Math.abs(touch.clientY - start.current.y))) move(dx < 0 ? 1 : -1);
    }}>
    <Sky enabled={index === 0} />
    <div className="ud-wash" />
    <div className="ud-parallax">
      <div className="ud-tracking">
        <div className="ud-pair" key={current.app}>
          <div className="ud-angle"><Phone slug={current.slug} priority /></div>
          <div className="ud-angle"><Phone slug={current.slug} frame={current.app === "kora" || current.app === "food" ? "2" : "1"} priority /></div>
        </div>
      </div>
    </div>
    <div className="ud-intro">
      <h1><span><span>Build your app</span></span><span><span>with uniDev Studio</span></span></h1>
      <a href="#how" className="ud-scroll">How it works <ArrowDown size={16} /></a>
    </div>
    <div className="ud-films" role="group" aria-label="Switch featured design">
      {slides.map((slide, i) => <button key={slide.app} className={"ud-tile ud-" + slide.app} aria-label={slide.name}
        aria-pressed={i === index} onClick={() => setIndex(i)}>
        <Phone slug={slide.slug} /><Phone slug={slide.slug} frame={i > 1 ? "2" : "1"} />
      </button>)}
    </div>
    <div className="ud-caption" aria-live="polite">
      <Enter app={current.app} className="ud-use">
        <span>{current.name}<small>Use this design</small></span><ArrowUpRight size={22} />
      </Enter>
    </div>
  </section>;
}

function Story() {
  const [pose, setPose] = useState<LoopState>("hello");
  const [awake, setAwake] = useState(false);
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const timeline = gsap.timeline({
        scrollTrigger: { trigger: root.current, start: "top 78%", end: "top 14%", scrub: .42,
          onUpdate: self => setPose(poses[Math.min(3, Math.floor(self.progress * 4))]) },
      });
      timeline.addLabel("assemble")
        .from(".ud-slice", { xPercent: i => (i % 2 ? 1 : -1) * (80 + i * 19), y: i => (i - 3) * 35,
          rotation: i => (3 - i) * 9, autoAlpha: 0, duration: .7, ease: "power2.out", stagger: .065 }, "assemble")
        .from(".ud-built", { rotation: -14, scale: .82, duration: 1.15, ease: "none" }, "assemble")
        .from(".ud-rim", { autoAlpha: 0, scale: 1.12, duration: .25 }, .87);
    }, root);
    return () => mm.revert();
  }, { scope: root });
  return <section className="ud-story" id="how" ref={root}>
    <div>
      <button className="ud-pet" onPointerEnter={() => setAwake(true)} onPointerLeave={() => setAwake(false)}
        onClick={() => setAwake(v => !v)} aria-label="Surprise Parresseux">
        <Friend pose={awake ? "eureka" : pose} />
      </button>
      <h2>Meet Parresseux.</h2>
      <p>Describe your app. Parresseux turns your idea into screens you can edit by chat, preview on iPhone and Android, and export to Figma or React Native.</p>
      <Enter className="ud-pill" />
    </div>
    <div className="ud-built" aria-hidden="true">
      <div className="ud-rim" />
      {[0, 1, 2, 3, 4, 5, 6].map(i => <div className="ud-slice" key={i} style={{ backgroundImage: `url(/home/l${i}.png)` }} />)}
    </div>
  </section>;
}

function Gallery() {
  return <section id="gallery" className="ud-sheet">
    <div className="ud-heading"><h2>App designs</h2><Link href="/designs">View all <ArrowUpRight size={18}/></Link></div>
    <div className="ud-grid">
      {DESIGNS.map(d => <article key={d.app}>
        <a className={"ud-preview ud-" + d.app} href={`/apps/${d.app}/index.html`} aria-label={"Try " + d.name}>
          <Phone slug={d.slug} frame="1" /><Phone slug={d.slug} /><Phone slug={d.slug} frame="2" />
          <span>Try app <ArrowUpRight size={17} /></span>
        </a>
        <div className="ud-meta"><div><h3>{d.name}</h3><span>{d.kind}</span></div>
          <Enter app={d.app} className="ud-link">Use design <ArrowRight size={16} /></Enter>
        </div>
      </article>)}
    </div>
  </section>;
}

type Content = Record<string, string>;

function Details({ pricing, faq }: {pricing: Content; faq: Content}) {
  return <section className="ud-sheet ud-details" id="pricing">
    <h2>Pricing</h2>
    {[1,2,3].map(n => {
      const field = (key: string) => pricing["p" + n + key];
      return <details key={n}>
        <summary><span>{field("Name")}</span><span>{field("Price")}<small> / mo</small></span><Plus /></summary>
        <div className="ud-plan">
          <div><p>{field("Blurb")}</p><small>{field("Billed")}</small></div>
          <ul>{field("Features").split("\n").map(line => <li key={line}>{line}</li>)}</ul>
          {n === 1 ? <Enter className="ud-pill" /> : <Link className="ud-pill" href={safeHref(field("Href"))}>{field("Cta")} <ArrowUpRight size={18} /></Link>}
        </div>
      </details>;
    })}
    <p>{pricing.note}</p>
    <h2 id="faq">Questions</h2>
    {[1,2,3,4,5].map(i => <details className="ud-question" key={i}><summary>{faq["q"+i]}<Plus /></summary><p>{faq["a"+i]}</p></details>)}
  </section>;
}

export function Showcase({pricing, faq}: { pricing: Content; faq: Content }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    const el = root.current!;
    const select = gsap.utils.selector(el);
    mm.add("(min-width: 900px) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
      const smoother = ScrollSmoother.create({wrapper: select(".ud-wrap")[0], content: select(".ud-content")[0], smooth: .85, smoothTouch: 0 });
      const node = select(".ud-tracking")[0];
      const xTo = gsap.quickTo(node, "x", {duration: .8, ease: "power3.out"});
      const yTo = gsap.quickTo(node, "y", {duration: .8, ease: "power3.out"});
      const tilt = gsap.quickTo(select(".ud-pet")[0], "rotation", {duration: .4, ease: "power2.out"});
      const track = (event: PointerEvent) => {
        xTo((event.clientX / innerWidth - .5) * 46);
        yTo((event.clientY / innerHeight - .5) * 34);
        tilt((event.clientX / innerWidth - .4) * 24);
      };
      window.addEventListener("pointermove", track);
      return () => { window.removeEventListener("pointermove", track); smoother.kill(); };
    }, el);
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.timeline({defaults:{ease:"power4.out",duration:.85}})
        .from(".ud-nav > *", { y: -35, autoAlpha: 0, stagger: .035 })
        .from(".ud-intro h1 span span", { yPercent: 112, stagger: .09 }, .1)
        .from(".ud-films, .ud-scroll", { y: 18, autoAlpha: 0, stagger: .045 }, .29);
      gsap.to(".ud-parallax", { yPercent: 17, scale: .83, ease: "none", scrollTrigger: {trigger: ".ud-hero", start: "top top", end: "bottom top", scrub: true} });
      gsap.from(".ud-grid article", { y: 65, autoAlpha: 0, stagger: .07, duration: .78, ease: "power3.out",
        scrollTrigger: {trigger: ".ud-grid", start: "top 90%", once: true} });
      gsap.from(".ud-end .ud-friend", { rotate: -12, scale: .45, ease: "back.out(1.7)",
        scrollTrigger: {trigger: ".ud-end", start: "top 82%", end: "top 40%", scrub: .35} });
    }, el);
    const theme = ScrollTrigger.create({
      trigger: select(".ud-sheet")[0], start: "top 42px", endTrigger: select(".ud-end")[0], end: "top 42px",
      toggleClass: { targets: select(".ud-nav"), className: "ud-light" },
    });
    const jump = () => {
      const target = document.getElementById(location.hash.slice(1));
      if (target && el.contains(target)) {
        const smoother = ScrollSmoother.get();
        if (smoother) smoother.scrollTo(target, true, target.id === "how" ? "top top" : "top 76px");
        else target.scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
      }
    };
    const resolve = () => { ScrollTrigger.refresh(); jump(); };
    const id = requestAnimationFrame(resolve);
    window.addEventListener("hashchange", jump);
    const observer = new ResizeObserver(() => ScrollTrigger.refresh());
    observer.observe(select(".ud-details")[0]);
    return () => { cancelAnimationFrame(id); theme.kill(); observer.disconnect(); window.removeEventListener("hashchange", jump); mm.revert(); };
  }, {scope: root});

  return <div ref={root} className="ud">
    <a className="ud-skip" href="#main">Skip to content</a>
    <Navigation />
    <div className="ud-wrap"><div className="ud-content">
      <main id="main">
        <ShowcaseHero />
        <Story />
        <Gallery />
        <Details pricing={pricing} faq={faq} />
        <section className="ud-end" id="prompt">
          <Friend pose="cool" /><h2>What will you build?</h2>
          <Enter className="ud-pill" />
        </section>
      </main>
      <footer className="ud-footer">
        <Brand /><Link href="/account/projects">Projects</Link><Link href="/account/support">Support</Link>
        <Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link><Link href="/refunds">Refunds</Link>
        <Link href="/license">License</Link><a href="#main">Back to top ↑</a>
      </footer>
    </div></div>
  </div>;
}
