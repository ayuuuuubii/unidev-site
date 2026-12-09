"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  ArrowUp,
  Box,
  Check,
  ChevronDown,
  Code2,
  LayoutDashboard,
  PanelsTopLeft,
  Smartphone,
  Sparkles,
  Terminal,
  Waves,
  type LucideIcon,
} from "lucide-react";
import { Uni } from "./Uni";
import { FloatingIcons } from "./FloatingIcons";
import { HERO } from "./site-config";
import type { UniAction } from "./uni-draw";

gsap.registerPlugin(useGSAP);

// Words, examples, models and chips live in site-config.ts (HERO).
const EXAMPLES = HERO.examples;
const KIND_ICONS = { phone: Smartphone, landing: PanelsTopLeft, dashboard: LayoutDashboard, motion: Waves, three: Box };
const KINDS = HERO.kinds.map((k) => ({ ...k, Icon: KIND_ICONS[k.icon] }));
const HEADLINE = HERO.headline;

type ModelId = (typeof HERO.models)[number]["id"];
const MODEL_ICONS: Record<ModelId, LucideIcon> = { claude: Sparkles, "claude-code": Terminal, codex: Code2 };

/** The hero: one prompt box with a model picker, Uni sitting on its edge, typed example briefs, and the kind chips. */
export function PromptHero() {
  const [value, setValue] = useState("");
  const [typed, setTyped] = useState("");
  const [touched, setTouched] = useState(false);
  const [model, setModel] = useState<ModelId>(HERO.models[0].id);
  const [uni, setUni] = useState<{ action: UniAction; loops?: number }>({ action: "Hello", loops: 2 });
  const [notice, setNotice] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const root = useRef<HTMLElement>(null);
  const arrow = useRef<SVGSVGElement>(null);

  // The page's one orchestrated entrance.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap
          .timeline({ defaults: { ease: "power4.out" } })
          .from(".st-float", { autoAlpha: 0, scale: 0.6, duration: 1.1, stagger: 0.06, ease: "back.out(1.6)" }, 0.3)
          .from(".st-word", { yPercent: 110, duration: 1, stagger: 0.07 }, 0.1)
          .from(".st-hero-sub", { y: 18, autoAlpha: 0, duration: 0.9 }, 0.45)
          .from(".st-prompt", { y: 30, autoAlpha: 0, scale: 0.97, duration: 1 }, 0.55)
          .from(".st-kinds li", { y: 14, autoAlpha: 0, duration: 0.6, stagger: 0.05 }, 0.8)
          .from(".st-hero-note", { autoAlpha: 0, duration: 0.6 }, 1);
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  // Type and erase the example briefs until the visitor clicks or types.
  useEffect(() => {
    if (touched) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = setTimeout(() => setTyped(EXAMPLES[0]), 0);
      return () => clearTimeout(t);
    }
    let i = 0,
      n = 0,
      dir = 1,
      t: ReturnType<typeof setTimeout>;
    const step = () => {
      const text = EXAMPLES[i];
      n += dir;
      setTyped(text.slice(0, n));
      if (dir === 1 && n >= text.length) {
        dir = -1;
        t = setTimeout(step, 2200);
        return;
      }
      if (dir === -1 && n <= 0) {
        dir = 1;
        i = (i + 1) % EXAMPLES.length;
        t = setTimeout(step, 400);
        return;
      }
      t = setTimeout(step, dir === 1 ? 38 : 14);
    };
    t = setTimeout(step, 1400);
    return () => clearTimeout(t);
  }, [touched]);

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) {
      box.current?.focus();
      setUni({ action: "Asking", loops: 3 });
      return;
    }
    // The arrow leaves and comes back, like a message being sent.
    if (arrow.current && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap
        .timeline()
        .to(arrow.current, { y: -26, autoAlpha: 0, duration: 0.28, ease: "power2.in" })
        .set(arrow.current, { y: 22 })
        .to(arrow.current, { y: 0, autoAlpha: 1, duration: 0.45, ease: "back.out(2)" });
    }
    // No AI is connected in this preview: ask the visitor to connect one first, keeping their prompt and model.
    try {
      sessionStorage.setItem("studio-prompt", value);
      sessionStorage.setItem("studio-model", model);
    } catch {}
    setNotice(true);
    setUni({ action: "Asking", loops: 3 });
  };

  return (
    <section className="st-hero" aria-labelledby="hero-title" ref={root}>
      <FloatingIcons />
      <div className="st-hero-copy">
        <h1 id="hero-title" aria-label={HEADLINE}>
          {HEADLINE.split(" ").map((w, i, all) => (
            <span key={i} aria-hidden="true">
              <span className="st-word-mask">
                <span className="st-word">{w}</span>
              </span>
              {i < all.length - 1 ? " " : null}
            </span>
          ))}
        </h1>
        <p className="st-hero-sub">
          {HERO.sub}
        </p>
      </div>

      <form className="st-prompt" onSubmit={create}>
        <Uni action={uni.action} loops={uni.loops} onDone={() => setUni({ action: "Idle" })} className="st-prompt-uni" />
        <FloatingIcons mini />
        <label htmlFor="prompt" className="st-sr">
          Describe your app
        </label>
        <textarea
          id="prompt"
          ref={box}
          rows={2}
          value={value}
          placeholder={touched ? "Describe your app…" : typed}
          onFocus={() => setTouched(true)}
          onChange={(e) => {
            setTouched(true);
            setValue(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <div className="st-prompt-row">
          <div className="st-prompt-tools">
            <ModelSelect value={model} onChange={setModel} />
            <span className="st-prompt-kind">
              <Smartphone aria-hidden="true" size={14} />
              Mobile app<span className="st-kind-more"> · iOS and Android</span>
            </span>
          </div>
          <div className="st-prompt-actions">
            <span className="st-prompt-hint">Enter to send</span>
            <button type="submit" className="st-send" aria-label="Create">
              <ArrowUp ref={arrow} aria-hidden="true" size={20} strokeWidth={2.4} />
            </button>
          </div>
        </div>
      </form>

      {notice && (
        <p className="st-notice" role="status">
          Connect your AI first. Your prompt is kept. <a href="#connect">Connect your AI</a>
        </p>
      )}

      <ul className="st-kinds" aria-label="What the studio makes">
        {KINDS.map(({ label, live, Icon }) => (
          <li key={label} className={live ? "on" : undefined}>
            <Icon aria-hidden="true" size={15} />
            {label}
            {!live && <span>Soon</span>}
          </li>
        ))}
      </ul>
      <p className="st-hero-note">{HERO.note}</p>
    </section>
  );
}

/** The model picker in the prompt toolbar: a button that opens an accessible listbox of the supported agents. */
function ModelSelect({ value, onChange }: { value: ModelId; onChange: (id: ModelId) => void }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const current = HERO.models.find((m) => m.id === value) ?? HERO.models[0];
  const CurrentIcon = MODEL_ICONS[current.id];

  // Move focus to the selected option when the menu opens.
  useEffect(() => {
    if (!open) return;
    const options = list.current?.querySelectorAll<HTMLElement>('[role="option"]');
    const index = HERO.models.findIndex((m) => m.id === value);
    options?.[index]?.focus();
  }, [open, value]);

  // Close on a click outside or Escape.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (id: ModelId) => {
    onChange(id);
    setOpen(false);
    button.current?.focus();
  };

  const onListKeyDown = (e: React.KeyboardEvent<HTMLUListElement>) => {
    const items = Array.from(list.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? []);
    if (!items.length) return;
    const at = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      items[(at + step + items.length) % items.length]?.focus();
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      items[e.key === "Home" ? 0 : items.length - 1]?.focus();
    }
  };

  return (
    <div className="st-model" ref={wrap}>
      <button
        type="button"
        ref={button}
        className="st-model-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="st-model-list"
        aria-label={`AI model: ${current.label}`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <CurrentIcon aria-hidden="true" size={15} strokeWidth={2.2} />
        <span>{current.label}</span>
        <ChevronDown aria-hidden="true" size={14} strokeWidth={2.4} className={open ? "st-chev up" : "st-chev"} />
      </button>
      {open && (
        <ul className="st-model-menu" id="st-model-list" role="listbox" aria-label="AI model" ref={list} onKeyDown={onListKeyDown}>
          {HERO.models.map((m) => {
            const Icon = MODEL_ICONS[m.id];
            const on = m.id === value;
            return (
              <li
                key={m.id}
                role="option"
                aria-selected={on}
                tabIndex={-1}
                className={on ? "on" : undefined}
                onClick={() => choose(m.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    choose(m.id);
                  }
                }}
              >
                <Icon aria-hidden="true" size={16} strokeWidth={2.2} />
                <span className="st-model-text">
                  <span className="st-model-name">{m.label}</span>
                  <span className="st-model-note">{m.note}</span>
                </span>
                {on && <Check aria-hidden="true" size={16} strokeWidth={2.6} className="st-model-check" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
