/**
 * uniDev Studio website: ALL editable content and look in one file.
 * Change a value here, save, and the page at /studio updates live (next dev hot reload).
 * Rules for any agent editing this: see AGENTS.md, section "Studio website".
 */
import { siAndroid, siApple, siClaude, siExpo, siFigma, siNextdotjs, siReact, siTypescript } from "simple-icons";
import type { GradientSettings } from "./gradients";

/* ---------- Look ---------- */

/** The shader gradient behind the whole page (ShaderGradient-style settings). */
export const GRADIENT: GradientSettings = {
  color1: "#0000ff",
  color2: "#ba80b9",
  color3: "#d0bce1",
  density: 1.3,
  strength: 4,
  speed: 0.4,
  brightness: 1.2,
  grain: true,
  azimuth: 180,
  polar: 90,
  distance: 3.6,
  position: [-1.4, 0, 0],
  rotation: [0, 10, 50],
  scale: 1,
};

/** Page colours and shapes. Text must stay 4.5:1 on white; white on accent must stay 4.5:1. */
export const THEME = {
  accent: "#1a1aff",
  accentSoft: "#eef0ff",
  text: "#111114",
  muted: "#5e5e68",
  surface: "#f4f4f6",
  sheetOpacity: 0.94, // white sheets on the gradient; keep 0.9 or more so text stays readable
  radius: 28, // sheet corner radius in px (cards and buttons scale from it)
  floatingIcons: true,
};

/* ---------- Hero ---------- */

export const HERO = {
  headline: "Design your app with your own AI.",
  sub: "Describe it in one line. Your Claude, Claude Code or Codex designs it with uniDev’s design knowledge, and you see it on iPhone and Android.",
  note: "2 free generations · uses your own Claude or OpenAI account",
  /** Typed into the prompt box one after another. */
  examples: [
    "Design a mobile app for people who keep killing their houseplants",
    "Design a habit tracker app and give me the React Native code",
    "Design “Second Row”, an app to buy and sell pre-owned designer clothing in Morocco and France",
    "Design a booking app for a dental clinic, accessible to WCAG AA",
  ],
  /** The model picker inside the prompt box. ids are used by PromptHero. */
  models: [
    { id: "claude", label: "Claude", note: "Anthropic API key" },
    { id: "claude-code", label: "Claude Code", note: "Your subscription" },
    { id: "codex", label: "Codex", note: "OpenAI account" },
  ],
  /** Chips under the prompt box. icon: phone | landing | dashboard | motion | three */
  kinds: [
    { label: "Mobile app", live: true, icon: "phone" },
    { label: "Landing page", live: false, icon: "landing" },
    { label: "Dashboard", live: false, icon: "dashboard" },
    { label: "Motion", live: false, icon: "motion" },
    { label: "three.js", live: false, icon: "three" },
  ],
} as const;

/** Glass tiles floating around the hero. x/y = tile centre in % of the hero. wide = only from 1200px. */
export const FLOATING = {
  desktop: [
    { icon: siFigma, x: "7%", y: "15%", size: 76, rot: -10, delay: 0 },
    { icon: siReact, x: "4%", y: "43%", size: 64, rot: 8, delay: -1.4 },
    { icon: siApple, x: "10%", y: "70%", size: 58, rot: -6, delay: -2.6 },
    { icon: siClaude, x: "92%", y: "14%", size: 78, rot: 9, delay: -0.8 },
    { icon: siExpo, x: "95%", y: "41%", size: 60, rot: -8, delay: -2 },
    { icon: siAndroid, x: "89%", y: "68%", size: 66, rot: 6, delay: -3.2 },
    { icon: siNextdotjs, x: "18%", y: "30%", size: 48, rot: 12, delay: -1, wide: true },
    { icon: siTypescript, x: "82%", y: "28%", size: 46, rot: -12, delay: -2.3, wide: true },
  ],
  /** Phones: beside Uni, on the prompt box's top edge (x/y in px). */
  phone: [
    { icon: siFigma, x: "26px", y: "62px", size: 44, rot: -10, delay: 0 },
    { icon: siClaude, x: "92px", y: "34px", size: 52, rot: 8, delay: -1.6 },
    { icon: siReact, x: "156px", y: "66px", size: 40, rot: -6, delay: -3 },
  ],
};

/* ---------- Sections ---------- */

export const GALLERY = {
  title: "Made in uniStudio",
  lead: "Real results from the studio’s first tests. One line in, a full app design out.",
  items: [
    { title: "Mizan", kind: "Household finance app", brief: "Help a household in Morocco track expenses and save for a trip.", src: "/studio/made/mizan.webp", alt: "Mizan household budget with the available balance in dirhams", href: "/studio/mizan/index.html" },
    { title: "Second Row", kind: "Luxury resale marketplace", brief: "Find a pre-owned designer piece from a wardrobe in Morocco or France.", src: "/studio/made/second-row.webp", alt: "Second Row winter collection with an olive trench coat", href: "/studio/second-row/index.html" },
    { title: "Fennec", kind: "Banking app", brief: "Design a calm banking app where I can flip, freeze and set limits on my cards.", src: "/previews/fennec-banking-app/cover.webp", alt: "Fennec banking app, home screen: total balance, a blue debit card and December spending" },
    { title: "Kora", kind: "AI assistant app", brief: "Design an AI assistant app with streaming answers, voice mode and an image studio.", src: "/previews/kora-ai-assistant-app/cover.webp", alt: "Kora AI assistant app on a dark screen: greeting and four prompt cards" },
    { title: "Vela", kind: "Fashion shop app", brief: "Design a fashion shop app with colour swatches, a bag and live order tracking.", src: "/previews/vela-fashion-shop-app/cover.webp", alt: "Vela fashion shop app, home screen: a winter coats edit and clothing categories" },
    { title: "Stride", kind: "Fitness app", brief: "Design a fitness app with activity rings, training plans and a guided workout player.", src: "/previews/stride-fitness-app/cover.webp", alt: "Stride fitness app, today screen: activity rings, an upper body workout and a 12-day streak" },
    { title: "M Snack", kind: "Food delivery app", brief: "Design a food delivery app for a Casablanca snack shop, with tacos, pizzas and burgers priced in dirhams.", src: "/previews/m-snack-food-delivery-app/cover.webp", alt: "M Snack food delivery app, home screen: delivery address, search and a large tacos offer" },
    { title: "Wayfare", kind: "Flight booking app", brief: "Design a flight booking app with a seat map, filters and a boarding pass.", src: "/previews/wayfare-flight-booking-app/cover.webp", alt: "Wayfare flight booking app, search screen: Casablanca to Lisbon, round trip in December" },
  ],
};

export const STEPS = {
  title: "How it works",
  items: [
    { title: "Connect your AI", text: "Paste an Anthropic or OpenAI key, or add the uniDev connector to Claude, Claude Code or Codex." },
    { title: "Describe your app", text: "One line is enough. Uni asks one or two questions if something important is missing." },
    { title: "See it and take it", text: "Your app on iOS and Android, a landing page to launch it, the spec and the React Native code." },
  ],
};

export const PHONES = {
  title: "One design, iPhone and Android",
  lead: "Every result opens in a phone. Switch between iOS and Android to see the back button, headers, fonts and controls each one expects.",
  ios: { src: "/studio/made/plants-today.webp", alt: "Plant care app on iPhone" },
  android: { src: "/studio/made/plants-today-android.webp", alt: "The same screen on Android" },
};

/** Prices in US dollars. yearly = the full year's price; the page shows yearly / 12 per month. */
export const PRICING = {
  title: "Simple pricing",
  lead: "Start free. Pro gives you 120 generations and 300 images a month. Max has no generation limit and 1,000 images.",
  yearlyBadge: "-17%",
  fine: "Images are included in your plan and reset each month. For app and code generations you pay your AI provider directly.",
  free: {
    name: "Free",
    for: "Try the studio on a real app idea.",
    cta: "Start free",
    href: "#prompt",
    features: ["2 generations to try the studio", "6 app images to try","Phone preview on iOS and Android", "Landing page for your app", "Design spec and React Native code"],
  },
  plans: [
    {
      name: "Pro",
      for: "For people who design apps every week.",
      monthly: 24,
      yearly: 240,
      recommended: true,
      cta: "Get Pro",
      href: "/login",
      features: ["120 generations a month", "300 app images a month","Saved projects you can reopen and edit by chat", "Download a project that runs on localhost (Next.js + Expo)", "Export to Figma", "Everything in Free"],
    },
    {
      name: "Max",
      for: "For studios and teams shipping many apps.",
      monthly: 39,
      yearly: 384,
      recommended: false,
      cta: "Get Max",
      href: "/login",
      features: ["Unlimited generations", "1,000 app images a month", "Everything in Pro"],
    },
  ],
};

export const FAQ = {
  title: "Questions",
  items: [
    { q: "Which AI does the studio use?", a: "Yours. Paste an Anthropic or OpenAI API key, or add the uniDev connector to Claude, Claude Code or Codex and use your subscription there." },
    { q: "What is the uniDev connector?", a: "A connector you add once to your own agent. It gives your AI uniDev’s plan, design knowledge and checklist, and saves the result to your studio projects." },
    { q: "What counts as a generation?", a: "One prompt and the design it produces, counted the same way on the website and through the connector." },
    { q: "What happens to my API key?", a: "It is stored encrypted on our server, never shown in your browser or written to logs. You can test, replace or delete it at any time." },
    { q: "Can I cancel Pro or Max?", a: "Yes. Monthly plans stop at the end of the month; yearly plans stop at the end of the year you paid for." },
    { q: "Does uniDev bill for AI usage?", a: "No. You pay your AI provider directly. uniDev’s price covers the studio, the knowledge and the checks." },
  ],
};

export const CLOSING = {
  title: "Your next app starts with one line.",
  cta: "Describe your app",
};

/** The layers section: one real screen taken apart into its Figma layers, which come back together on scroll. */
export const LAYERS = {
  title: "Every screen arrives in layers.",
  lead: "Open it in Figma and every part is editable: auto layout, components, real text. The same file ships as React Native code.",
  screen: { src: "/previews/m-snack-food-delivery-app/cover.webp", alt: "M Snack food delivery app, home screen", app: "M Snack", w: 390, h: 844 },
  // Boxes in screen points (390 × 844), in the order they are placed.
  items: [
    { name: "Status bar", kind: "frame", x: 0, y: 0, w: 390, h: 50 },
    { name: "Delivery address", kind: "auto", x: 14, y: 54, w: 362, h: 58 },
    { name: "Search field", kind: "component", x: 16, y: 112, w: 358, h: 60 },
    { name: "Offer card", kind: "component", x: 16, y: 178, w: 358, h: 180 },
    { name: "Categories", kind: "auto", x: 0, y: 372, w: 390, h: 162 },
    { name: "Ready in 20 minutes", kind: "auto", x: 0, y: 544, w: 390, h: 200 },
    { name: "Tab bar", kind: "component", x: 14, y: 742, w: 362, h: 78 },
  ],
} as const;
