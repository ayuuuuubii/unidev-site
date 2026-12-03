"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import gsap from "gsap";
import { Pause, Play } from "lucide-react";

/*
 * "From the site to your folder": a motion walkthrough of a real purchase, drawn on real screenshots of the site,
 * the real Polar checkout and the real contents of the Kora ZIP. A cursor moves and clicks, the window's address
 * changes with each step. It plays while on screen, stops on a tapped step, and rests under reduced motion.
 */

type Step = { id: "pick" | "pay" | "zip" | "open"; title: string; text: string; url: string };

const STEPS: Step[] = [
  { id: "pick", title: "Pick an app", text: "Tap through the live demo, then press Buy under the one you want.", url: "unidev.online/#apps" },
  { id: "pay", title: "Pay at checkout", text: "Polar takes the payment and works out VAT or sales tax for your country.", url: "buy.polar.sh/kora-ai-assistant-app-design" },
  { id: "zip", title: "Download the ZIP", text: "Your download appears after payment and arrives by email with the receipt.", url: "Downloads/kora-app.zip" },
  { id: "open", title: "Open it and build", text: "Open app/index.html: every screen runs, ready to copy into your own app.", url: "kora-app/app/index.html" },
];

/* Where the cursor goes in each scene, as a share of the window (x, y), and what it clicks. */
const TARGETS: Record<Step["id"], ([number, number] | string)[]> = {
  pick: [[0.18, 0.2], [0.112, 0.925]],
  pay: [[0.68, 0.1], [0.68, 0.74]],
  zip: [".tut-finder-head", ".tut-file.is-open"],
  open: [[0.42, 0.46], [0.58, 0.46]],
};

const ZIP_TREE = [
  { name: "kora-app", depth: 0, dir: true },
  { name: "app", depth: 1, dir: true },
  { name: "index.html", depth: 2 },
  { name: "app.css", depth: 2 },
  { name: "app.js", depth: 2 },
  { name: "kit", depth: 1, dir: true },
  { name: "README.md", depth: 1 },
  { name: "LICENSE.txt", depth: 1 },
];

const STEP_S = 4.6;
const RM = "(prefers-reduced-motion: reduce)";
const subscribeMotion = (cb: () => void) => {
  const m = window.matchMedia(RM);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

export function Tutorial() {
  const [step, setStep] = useState(0);
  // Reduced motion: no autoplay and every scene at rest (false on the server, read from the browser after hydration).
  const still = useSyncExternalStore(subscribeMotion, () => window.matchMedia(RM).matches, () => false);
  const [chosen, setPlaying] = useState(true);
  const playing = chosen && !still;
  const root = useRef<HTMLElement>(null);
  const win = useRef<HTMLDivElement>(null);
  const visible = useRef(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // One timeline per step: the scene comes in, the cursor travels to each target and clicks, then the next step.
  useEffect(() => {
    const w = win.current;
    if (!w) return;
    const id = STEPS[step].id;
    const scene = w.querySelector<HTMLElement>(`[data-scene="${id}"]`);
    const cursor = w.querySelector<HTMLElement>(".tut-cursor");
    const ring = w.querySelector<HTMLElement>(".tut-ring");
    if (!scene || !cursor || !ring) return;

    const ctx = gsap.context(() => {
      gsap.set(w.querySelectorAll("[data-scene]"), { autoAlpha: 0 });
      if (still) {
        gsap.set(scene, { autoAlpha: 1 });
        gsap.set(scene.querySelectorAll(".tut-anim"), { clearProps: "all" });
        gsap.set(cursor, { autoAlpha: 0 });
        return;
      }
      const box = w.getBoundingClientRect();
      const at = (t: [number, number] | string) => {
        if (typeof t === "string") {
          const r = w.querySelector(t)?.getBoundingClientRect();
          return r ? { x: r.left - box.left + Math.min(r.width / 2, 60), y: r.top - box.top + r.height / 2 } : { x: 0, y: 0 };
        }
        return { x: t[0] * box.width, y: t[1] * box.height };
      };
      const tl = gsap.timeline({
        paused: !playing,
        onComplete: () => {
          if (!visible.current) {
            // Wait off screen; carry on once it is seen again.
            const t = window.setInterval(() => {
              if (visible.current) {
                window.clearInterval(t);
                setStep((s) => (s + 1) % STEPS.length);
              }
            }, 400);
            return;
          }
          setStep((s) => (s + 1) % STEPS.length);
        },
      });
      tl.fromTo(scene, { autoAlpha: 0, scale: 1.02 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: "power2.out" });
      tl.fromTo(cursor, { autoAlpha: 0, ...at([0.86, 0.9]) }, { autoAlpha: 1, duration: 0.25 }, 0.2);

      // Scene details
      if (id === "pay") {
        tl.add(() => scene.querySelector(".tut-typed")?.classList.remove("is-typed"), 0);
      }
      if (id === "zip") {
        tl.from(scene.querySelectorAll(".tut-file"), { autoAlpha: 0, x: -10, stagger: 0.07, duration: 0.3, ease: "power2.out" }, 0.4);
      }

      TARGETS[id].forEach((pt, i) => {
        const p = at(pt);
        tl.to(cursor, { ...p, duration: 0.9, ease: "power3.inOut" }, i === 0 ? 0.5 : ">+0.5");
        tl.to(cursor, { scale: 0.82, duration: 0.1, yoyo: true, repeat: 1 });
        tl.fromTo(ring, { ...p, scale: 0.3, autoAlpha: 0.9 }, { scale: 1.8, autoAlpha: 0, duration: 0.6, ease: "power2.out" }, "<");
        if (id === "pay" && i === 0) tl.add(() => scene.querySelector(".tut-typed")?.classList.add("is-typed"));
        if (id === "pay" && i === 1) tl.to(scene.querySelector(".tut-paid"), { autoAlpha: 1, y: 0, duration: 0.4, ease: "back.out(2)" }, ">-0.1");
        if (id === "zip" && i === 1) tl.to(scene.querySelector(".tut-file.is-open"), { backgroundColor: "rgba(91,46,255,0.14)", duration: 0.2 }, "<");
        if (id === "open" && i === 1) tl.to(scene.querySelector(".tut-os"), { autoAlpha: 1, duration: 0.3 }, "<");
      });
      tl.to({}, { duration: Math.max(0.6, STEP_S - tl.duration()) });
    }, w);
    return () => ctx.revert();
  }, [step, playing, still]);

  const go = useCallback((i: number) => {
    setStep(i);
    setPlaying(false);
  }, []);

  return (
    <section className="tut" id="how" aria-labelledby="tut-title" ref={root}>
      <div className="wrap">
        <div className="tut-head">
          <h2 id="tut-title">From the site to your folder</h2>
          <p>A real purchase of the Kora app design, step by step. Watch it play, or tap a step to stop on it.</p>
        </div>

        <div className="tut-grid">
          <div className="tut-side">
            <ol className="tut-steps">
              {STEPS.map((s, i) => (
                <li key={s.id}>
                  <button type="button" className={`tut-step${i === step ? " is-current" : ""}`} aria-current={i === step ? "step" : undefined} onClick={() => go(i)}>
                    <span className="tut-num" aria-hidden="true">{i + 1}</span>
                    <span className="tut-txt">
                      <strong>{s.title}</strong>
                      <span>{s.text}</span>
                    </span>
                    {i === step && playing && !still && <span className="tut-bar" style={{ animationDuration: `${STEP_S}s` }} aria-hidden="true" />}
                  </button>
                </li>
              ))}
            </ol>
            {!still && (
              <button type="button" className="tut-play" onClick={() => setPlaying((p) => !p)} aria-pressed={!playing}>
                {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
                {playing ? "Pause the walkthrough" : "Play the walkthrough"}
              </button>
            )}
          </div>

          <div className="tut-window" aria-hidden="true">
            <div className="tut-chrome">
              <span className="tut-dots"><i /><i /><i /></span>
              <span className="tut-url">{STEPS[step].url}</span>
            </div>
            <div className="tut-view" ref={win}>
              <div className="tut-scene" data-scene="pick">
                <Image src="/tutorial/pick.webp" alt="" fill sizes="(max-width: 860px) 100vw, 700px" />
              </div>
              <div className="tut-scene" data-scene="pay">
                <Image src="/tutorial/checkout.webp" alt="" fill sizes="(max-width: 860px) 100vw, 700px" />
                <span className="tut-typed tut-anim">you@studio.example</span>
                <span className="tut-paid tut-anim">Payment received</span>
              </div>
              <div className="tut-scene tut-scene-zip" data-scene="zip">
                <div className="tut-finder">
                  <div className="tut-finder-head">kora-app.zip</div>
                  <ul>
                    {ZIP_TREE.map((f) => (
                      <li key={`${f.depth}-${f.name}`} className={`tut-file${f.name === "index.html" ? " is-open" : ""}`} style={{ paddingLeft: 16 + f.depth * 22 }}>
                        <span className={f.dir ? "tut-ic-dir" : "tut-ic-file"} />
                        {f.name}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="tut-scene tut-scene-open" data-scene="open">
                <Image src="/tutorial/open.webp" alt="" fill sizes="(max-width: 860px) 100vw, 700px" />
                <span className="tut-os tut-anim">Every screen runs in your browser</span>
              </div>
              <svg className="tut-cursor" viewBox="0 0 24 24" width="26" height="26">
                <path d="M4 2l16 9.5-7 1.5-3.5 7z" fill="#111" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
              </svg>
              <span className="tut-ring" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
