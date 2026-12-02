"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Step = { id: string; title: string; text: string };

const STEPS: Step[] = [
  { id: "pay", title: "Pay once", text: "Checkout takes a minute and your receipt arrives by email right away." },
  { id: "mail", title: "Get the download link", text: "A private download link for your ZIP, on screen and in the same inbox." },
  { id: "zip", title: "Unzip the folder", text: "Inside: the website files, a README with setup steps and the license." },
  { id: "use", title: "Put it to work", text: "Pick the way that suits you. Every way uses the same files." },
];

const METHODS = [
  { id: "host", name: "Drop it on a host", text: "Drag the folder onto Netlify Drop, Vercel or your hosting panel and get a live link." },
  { id: "edit", name: "Edit it yourself", text: "Open it in a code editor and change the text, colours and images. One CSS file holds the colours." },
  { id: "hand", name: "Hand it on", text: "Give the folder to your developer or an AI coding tool. Plain HTML, CSS and JavaScript, nothing to install." },
] as const;

const STEP_MS = 4200;

/** A short motion tutorial: what happens after someone buys a template, and three ways to use it. */
export function HowItWorks() {
  const [step, setStep] = useState(0);
  const [method, setMethod] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [still, setStill] = useState(false);
  const root = useRef<HTMLElement>(null);
  const seen = useRef(false);

  // Only play once the section is on screen, never with reduced motion.
  useEffect(() => {
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setStill(rm);
    if (rm) setPlaying(false);
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      seen.current = e.isIntersecting;
      el.classList.toggle("is-on", e.isIntersecting);
    }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The timeline: the four steps, then the last step cycles through the three ways to use it.
  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      if (!seen.current) return;
      setStep((s) => {
        if (s < STEPS.length - 1) return s + 1;
        let restart = false;
        setMethod((m) => {
          if (m < METHODS.length - 1) return m + 1;
          restart = true;
          return 0;
        });
        return restart ? 0 : s;
      });
    }, STEP_MS);
    return () => window.clearInterval(t);
  }, [playing]);

  const stage = useRef<HTMLDivElement>(null);
  const go = useCallback((i: number) => {
    setStep(i);
    setPlaying(false);
    // On phones the screen sits above the steps: bring it back into view so the step is seen playing.
    if (window.innerWidth <= 860) stage.current?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
  }, [still]);

  const pickMethod = useCallback((i: number) => {
    setStep(STEPS.length - 1);
    setMethod(i);
    setPlaying(false);
  }, []);

  const current = STEPS[step];

  return (
    <section className="how" id="how" aria-labelledby="how-title" ref={root}>
      <div className="wrap">
        <div className="head">
          <h2 id="how-title">What happens after you buy</h2>
          <p>From checkout to a live website in four steps. Watch it play, or tap a step to stop on it.</p>
        </div>

        <div className="how-grid">
          <ol className="how-steps">
            {STEPS.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  className={`how-step${i === step ? " is-current" : ""}${i < step ? " is-done" : ""}`}
                  aria-current={i === step ? "step" : undefined}
                  onClick={() => go(i)}
                >
                  <span className="how-num" aria-hidden="true">{i + 1}</span>
                  <span className="how-txt">
                    <strong>{s.title}</strong>
                    <span>{s.text}</span>
                  </span>
                  {i === step && playing && !still && <span className="how-bar" style={{ animationDuration: `${STEP_MS}ms` }} aria-hidden="true" key={`${step}-${method}`} />}
                </button>
              </li>
            ))}
          </ol>

          <div className="how-stage" ref={stage} data-step={current.id} data-method={METHODS[method].id}>
            <div className="how-screen" aria-hidden="true">
              {/* 1. Checkout */}
              <div className="scene scene-pay">
                <div className="pay-card">
                  <span className="pay-row"><i />All templates bundle<b>$129</b></span>
                  <span className="pay-btn">Pay $129</span>
                  <span className="pay-ok">Paid</span>
                </div>
              </div>
              {/* 2. Email */}
              <div className="scene scene-mail">
                <div className="mail">
                  <span className="mail-from">uniDev</span>
                  <span className="mail-subj">Your templates are ready</span>
                  <span className="mail-line" />
                  <span className="mail-line short" />
                  <span className="mail-btn">Download ZIP</span>
                </div>
              </div>
              {/* 3. Unzip */}
              <div className="scene scene-zip">
                <div className="zip-icon">ZIP</div>
                <ul className="files">
                  <li>index.html</li>
                  <li>styles.css</li>
                  <li>script.js</li>
                  <li>README.md</li>
                  <li>LICENSE.txt</li>
                </ul>
              </div>
              {/* 4. Use it, three ways */}
              <div className="scene scene-use">
                <div className="use use-host">
                  <span className="host-drop">Drop your folder here</span>
                  <span className="host-folder">my-site</span>
                  <span className="host-url">my-site.netlify.app</span>
                </div>
                <div className="use use-edit">
                  <span className="code"><em>--accent:</em> <b className="sw" /> <span className="val" /></span>
                  <span className="code dim">h1 &#123; font-size: 64px &#125;</span>
                  <span className="code dim">.hero &#123; padding: 96px 0 &#125;</span>
                  <span className="preview"><i /></span>
                </div>
                <div className="use use-hand">
                  <span className="hand-folder">my-site</span>
                  <span className="hand-arrow" />
                  <span className="hand-to"><i />Your developer</span>
                  <span className="hand-to two"><i />AI coding tool</span>
                </div>
              </div>
            </div>

            <div className="how-methods" role="group" aria-label="Ways to use your template">
              {METHODS.map((m, i) => (
                <button
                  key={m.id}
                  type="button"
                  className={`how-method${step === STEPS.length - 1 && i === method ? " is-current" : ""}`}
                  aria-pressed={step === STEPS.length - 1 && i === method}
                  onClick={() => pickMethod(i)}
                >
                  {m.name}
                </button>
              ))}
            </div>
            <p className="how-caption" aria-live="polite">
              {step === STEPS.length - 1 ? METHODS[method].text : current.text}
            </p>

            {!still && (
              <button type="button" className="how-play" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause the tutorial" : "Play the tutorial"}>
                {playing ? (
                  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" /></svg>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
