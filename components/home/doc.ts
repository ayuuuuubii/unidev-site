/**
 * The home page as one document: an ordered list of sections (each with its words, links and pictures) and style
 * overrides per element and screen size. The live editor (/editor) edits this document; the page renders it.
 * The document in the code is home-doc.json; a document published from the editor is stored in Supabase (site_docs).
 * Whichever is newer is the one the site shows.
 */

export type Bp = "desktop" | "tablet" | "phone";
export const BPS: Bp[] = ["desktop", "tablet", "phone"];
export const BP_WIDTH: Record<Bp, number> = { desktop: 1440, tablet: 834, phone: 390 };

export type SectionType =
  | "nav" | "hero" | "layers" | "gallery" | "features" | "how" | "mobile" | "pricing" | "faq" | "closing"
  | "uhero" | "ureveal" | "usentence" | "utools" | "ulogos" | "ushowcase" | "ufooter";
export type Section = { id: string; type: SectionType; hidden?: boolean; props: Record<string, string> };
/** Style overrides: element key ("hero.title", or "hero" for the section itself) → screen size → CSS property → value. */
export type Styles = Record<string, Partial<Record<Bp, Record<string, string>>>>;
export type HomeDoc = { updatedAt: string; sections: Section[]; styles: Styles };

export type FieldKind = "text" | "long" | "list" | "link" | "image";
export type Field = { key: string; label: string; kind: FieldKind };

type TypeDef = { label: string; fields: Field[]; defaults: Record<string, string> };

const f = (key: string, label: string, kind: FieldKind = "text"): Field => ({ key, label, kind });

export const TYPES: Record<SectionType, TypeDef> = {
  nav: {
    label: "Navigation",
    fields: [
      f("logo", "Logo", "image"), f("brand", "Brand"),
      f("l1", "Link 1"), f("l1Href", "Link 1 address", "link"),
      f("mcp", "Pill"), f("mcpHref", "Pill address", "link"),
      f("l4", "Link 4"), f("l4Href", "Link 4 address", "link"),
      f("signIn", "Sign in"), f("signInHref", "Sign in address", "link"),
      f("cta", "Button"), f("ctaHref", "Button address", "link"),
    ],
    defaults: {
      logo: "/home/logo.png", brand: "uniDev Studio",
      l1: "Design", l1Href: "/designs", mcp: "MCP Claude", mcpHref: "/claude",
      l4: "Pricing", l4Href: "#pricing",
      signIn: "Sign in", signInHref: "/login", cta: "Get started", ctaHref: "/register",
    },
  },
  hero: {
    label: "Hero",
    fields: [f("bg", "Background", "image"), f("gradient", "Gradient image", "image"), f("title", "Title", "long"), f("sub", "Subtitle", "long"), f("placeholder", "Prompt placeholder")],
    defaults: {
      bg: "", gradient: "",
      title: "Build something with uniDev Studio", sub: "Bring a new product, an internal tool or a whole business to life.",
      placeholder: "Ask uniDev Studio to build a blog…",
    },
  },
  layers: {
    label: "Layers",
    fields: [f("bg", "Background", "image"), f("title", "Title", "long"), f("body", "Text", "long"), f("panel", "Panel title"), f("progress", "Progress"), f("hint", "Hint")],
    defaults: {
      bg: "", title: "Every screen arrives\nin layers.",
      body: "Open it in Figma: auto layout, components, real text. The same file ships as React Native code.",
      panel: "Layers", progress: "3 of 7 in place", hint: "Scroll to put the screen together.",
    },
  },
  gallery: {
    label: "Gallery",
    fields: [f("bg", "Background", "image"), f("eyebrow", "Eyebrow"), f("title", "Title", "long"), f("sub", "Subtitle", "long"), f("btn1", "Button 1"), f("btn1Href", "Button 1 address", "link"), f("btn2", "Button 2"), f("btn2Href", "Button 2 address", "link")],
    defaults: {
      bg: "", eyebrow: "Made with uniDev Studio", title: "Six apps,\nready to be yours", sub: "Pick a design. We put it in your brand, for iPhone and Android.",
      btn1: "See all designs", btn1Href: "/designs", btn2: "Get started", btn2Href: "/register",
    },
  },
  features: {
    label: "Your app, step by step",
    fields: [f("title", "Title", "long"), f("sub", "Subtitle", "long"), f("brand", "Demo brand name"), f("cta", "Button"), f("ctaHref", "Button address", "link")],
    defaults: {
      title: "From what you sell to your app",
      sub: "Tell us what you sell and add your photos. We design a mobile app in your brand, ready for iPhone and Android.",
      brand: "Alba",
      cta: "Start my app", ctaHref: "/register",
    },
  },
  how: {
    label: "What you get",
    fields: [
      f("title", "Title"), f("sub", "Subtitle", "long"),
      ...[1, 2, 3, 4].flatMap((n) => [f(`c${n}Title`, `Card ${n} title`), f(`c${n}Body`, `Card ${n} text`, "long")]),
      f("cta", "Button"), f("ctaHref", "Button address", "link"),
    ],
    defaults: {
      title: "What you get with your app", sub: "Everything you need to show it, build it and ship it.",
      c1Title: "iPhone and Android preview", c1Body: "Your app previewed on both platforms.",
      c2Title: "Design spec", c2Body: "Your colours, type and spacing, written down.",
      c3Title: "React Native code", c3Body: "Clean Expo components you can run and change.",
      c4Title: "Figma export and landing page", c4Body: "Editable screens for your designer, and a page to present your app.",
      cta: "Start my app", ctaHref: "/register",
    },
  },
  mobile: {
    label: "iPhone and Android",
    fields: [
      f("bg", "Background", "image"), f("title", "Title", "long"), f("body", "Text", "long"),
      f("chip1", "iPhone button"), f("chip2", "Android button"), f("pick", "App picker label"), f("note", "Note", "long"),
    ],
    defaults: {
      bg: "", title: "One design,\niPhone and Android.",
      body: "Switch the platform and watch the same app change. Each one gets its own status bar, navigation and type, in your brand.",
      chip1: "iPhone", chip2: "Android", pick: "Try it with another app:",
      note: "Ready for the App Store and Google Play.",
    },
  },
  pricing: {
    label: "Pricing",
    fields: [
      f("bg", "Background", "image"), f("title", "Title"), f("sub", "Subtitle", "long"), f("badge", "Popular badge"),
      ...[1, 2, 3].flatMap((n) => [
        f(`p${n}Name`, `Plan ${n} name`), f(`p${n}Price`, `Plan ${n} price`), f(`p${n}Billed`, `Plan ${n} billing`), f(`p${n}Blurb`, `Plan ${n} text`, "long"),
        f(`p${n}Cta`, `Plan ${n} button`), f(`p${n}Href`, `Plan ${n} address`, "link"), f(`p${n}Features`, `Plan ${n} features (one per line)`, "list"),
      ]),
      f("note", "Note", "long"),
    ],
    defaults: {
      bg: "", title: "One plan: uniDev Pro", sub: "Start free. Join the waitlist to lock the founding price when Pro opens.", badge: "Founding offer",
      p1Name: "Free", p1Price: "$0", p1Billed: "No card needed", p1Blurb: "Try the Studio on a real app idea.", p1Cta: "Start free", p1Href: "#prompt",
      p1Features: "2 free app designs in Studio\nPhone preview on iOS and Android\nDesign spec and React Native code",
      p2Name: "Pro yearly", p2Price: "$8.25", p2Billed: "$99 the first year, then $149", p2Blurb: "For people who build apps with their own AI agent.", p2Cta: "Join the waitlist", p2Href: "/pro#join",
      p2Features: "MCP connector for Claude, ChatGPT, Cursor and more\nThe full mobile library and uniDev Skills\nA new app kit every month\nWebsite → app, with monthly credits\n100 Studio designs a month, unlimited with your own agent\nFigma export and React Native code",
      p3Name: "Pro monthly", p3Price: "$19", p3Billed: "Billed monthly, cancel any time", p3Blurb: "The same plan, month by month.", p3Cta: "Join the waitlist", p3Href: "/pro#join",
      p3Features: "Everything in Pro yearly\nCancel any time",
      note: "Your agent runs on your own AI account, so you don't pay twice for tokens. Website → app runs on uniDev, within your plan's monthly credits.",
    },
  },
  faq: {
    label: "FAQ",
    fields: [
      f("bg", "Background", "image"), f("title", "Title", "long"), f("sub", "Subtitle"),
      f("ask", "Help card title"), f("askSub", "Help card text", "long"), f("askBtn", "Help card button"), f("askHref", "Help card address", "link"),
      ...[1, 2, 3, 4, 5].flatMap((n) => [f(`q${n}`, `Question ${n}`), f(`a${n}`, `Answer ${n}`, "long")]),
    ],
    defaults: {
      bg: "", title: "Frequently asked questions", sub: "What to know before you build your first app.",
      ask: "Still have a question?", askSub: "Write to us and we will help you get started.", askBtn: "Contact us", askHref: "/account/support",
      q1: "What is uniDev Studio?", a1: "uniDev Studio builds apps with AI. Describe what you want in plain language, then preview and refine the first version.",
      q2: "Do I need to know how to code?", a2: "No. You describe the app and refine it by chat. The design spec and React Native code come with it when you want to go further.",
      q3: "Can I build for iPhone and Android?", a3: "Yes. Every app is previewed on both platforms, so you can adjust the experience for each screen size.",
      q4: "Can I make changes after the first draft?", a4: "Yes. Ask for changes in plain language and the studio updates the screens. Saved projects can be reopened and edited later.",
      q5: "Who owns the apps I make?", a5: "You do. The apps and code you make are yours to use, change and sell, for yourself or for clients. We claim no ownership. To show an app to someone, share its preview link or QR code.",
    },
  },
  closing: {
    label: "Closing and footer",
    fields: [
      f("bg", "Background", "image"), f("title", "Title"), f("sub", "Text", "long"), f("placeholder", "Prompt placeholder"), f("note", "Note under the prompt"),
      f("brand", "Brand"), f("tagline", "Footer tagline", "long"), f("copyright", "Copyright"), f("lang", "Language"),
    ],
    defaults: {
      bg: "", title: "Ready to bring your idea to life?",
      sub: "Tell us what you sell. We design your app in your brand, for iPhone and Android.",
      placeholder: "I sell coats and jackets…", note: "Free to start. No card needed.",
      tagline: "Mobile app designs in your brand, for iPhone and Android.",
      brand: "uniDev Studio", copyright: "© uniDev Studio", lang: "English",
    },
  },

  // ───────── The redesign (white, ink, LOOP amber). The home page is built from these plus pricing and faq. ─────────
  uhero: {
    label: "Hero",
    fields: [
      f("line1", "Headline, line 1"), f("line2", "Headline, line 2"), f("line3", "Headline, line 3"), f("chip", "Amber word after line 3"),
      f("sub", "Text under the headline", "long"),
    ],
    defaults: {
      line1: "Design", line2: "with your", line3: "own", chip: "AI",
      sub: "Describe your app. Your own AI designs every screen for iPhone and Android, and you change it in chat. The app and its code are yours.",
    },
  },
  ureveal: {
    label: "Story paragraph",
    fields: [f("title", "Hidden title (for screen readers)"), f("story", "Paragraph: [amber:…], [ink:…] or [line:…] make a sticker", "long")],
    defaults: {
      title: "Why uniDev",
      story: "uniDev lets [amber:your own AI] design [ink:every screen] of your app. You describe it, it draws it for iPhone and Android, and you change anything in [line:plain words.] Every edit is a new version, so nothing is ever lost.",
    },
  },
  usentence: {
    label: "Moving sentence",
    fields: [f("bits", "One piece per line: words, [amber:…] / [ink:…] / [line:…] stickers, (cursor) (phone) (bolt) (heart) (star) (flower) shapes", "list")],
    defaults: {
      bits: "Describe your idea\n[amber:in plain words]\n(cursor)\nsee\n[ink:every screen]\non iPhone and Android,\n(phone)\nchange it\n[line:in chat]\n(bolt)\nand ship\n[amber:real code.]",
    },
  },
  utools: {
    label: "What you get",
    fields: [
      f("title", "Hidden title (for screen readers)"),
      ...[1, 2, 3, 4].flatMap((n) => [f(`t${n}Name`, `Tool ${n} name`), f(`t${n}Title`, `Tool ${n} title`), f(`t${n}Body`, `Tool ${n} text`, "long"), f(`t${n}Cta`, `Tool ${n} button`), f(`t${n}Href`, `Tool ${n} address`, "link")]),
    ],
    defaults: {
      title: "What you get",
      t1Name: "Studio", t1Title: "“Keep the map. Move the button.”", t1Body: "Studio uses your own AI key to design every screen for iPhone and Android. Each edit you ask for in chat is a new version, so you can undo any change.", t1Cta: "Open Studio", t1Href: "/studio/new",
      t2Name: "Your agent", t2Title: "Your agent, working in uniDev.", t2Body: "Connect Claude, Codex, OpenCode, Cursor, Gemini CLI or GitHub Copilot. Skills guide each design step, 120 mobile UI/UX rules keep it sharp, and you see the token cost first.", t2Cta: "Connect your agent", t2Href: "/claude",
      t3Name: "Mobile library", t3Title: "Try a swipe. See the code.", t3Body: "Live React Native demos, from glass tab bars to paywalls, plus open-source components, icons, fonts and colours.", t3Cta: "Browse the library", t3Href: "/library",
      t4Name: "App designs", t4Title: "Six apps, screen by screen.", t4Body: "Complete designs for everyday tasks, from ordering lunch to booking a flight. Buy once, open in Figma, ship in React Native.", t4Cta: "See the designs", t4Href: "/designs",
    },
  },
  ulogos: {
    label: "AI logos",
    fields: [f("title", "Hidden title (for screen readers)")],
    defaults: { title: "Works with the AI you already use" },
  },
  ushowcase: {
    label: "Six apps",
    fields: [
      f("title", "Title", "long"), f("cta", "Button"), f("ctaHref", "Button address", "link"),
      f("hookBank", "Fennec line"), f("hookFood", "M Snack line"), f("hookFlight", "Wayfare line"),
      f("hookKora", "Kora line"), f("hookStride", "Stride line"), f("hookVela", "Vela line"),
    ],
    defaults: {
      title: "Six apps,\nscreen by screen", cta: "See all designs", ctaHref: "/designs",
      hookBank: "Check your balance before you send money.", hookFood: "Follow your fries to the front door.", hookFlight: "Pick a flight that lets you sleep in.",
      hookKora: "Ask your AI assistant a follow-up question.", hookStride: "See how far your legs took you.", hookVela: "Find the jacket that completes your outfit.",
    },
  },
  ufooter: {
    label: "Footer",
    fields: [f("line", "Big line"), f("amber", "Amber words"), f("cta", "Button"), f("ctaHref", "Button address", "link"), f("small", "Small print")],
    defaults: {
      line: "Design mobile apps with", amber: "your own AI.", cta: "Start designing", ctaHref: "#prompt",
      small: "© 2026 uniDev. LOOP says: “Just resting my pixels.”",
    },
  },
};

export const SECTION_TYPES = Object.keys(TYPES) as SectionType[];
/** The sections the redesigned home page is made of, in their default order. Older types stay readable only. */
export const U_TYPES: SectionType[] = ["uhero", "ureveal", "usentence", "utools", "ulogos", "ushowcase", "pricing", "faq", "ufooter"];

/** Splits "words [amber:sticker] words" into plain parts and stickers. */
export function stickers(text: string): ({ t: "w"; text: string } | { t: "s"; tone: "amber" | "ink" | "line"; text: string })[] {
  const out: ({ t: "w"; text: string } | { t: "s"; tone: "amber" | "ink" | "line"; text: string })[] = [];
  const re = /\[(amber|ink|line):([^\]]{1,120})\]/g;
  let at = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > at) out.push({ t: "w", text: text.slice(at, m.index) });
    out.push({ t: "s", tone: m[1] as "amber" | "ink" | "line", text: m[2] });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ t: "w", text: text.slice(at) });
  return out;
}
/** The plain text of a field that may hold [tone:…] stickers. */
export const plainText = (text: string) => stickers(text).map((p) => p.text).join("");

/** A section with every field filled (missing ones from the type's defaults). */
export function withDefaults(s: Section): Section {
  return { ...s, props: { ...TYPES[s.type].defaults, ...s.props } };
}

// ───────── Safety: everything that reaches the page from a stored document goes through here ─────────

const KEY = /^[a-z][a-z0-9-]{0,30}(\.[a-zA-Z][a-zA-Z0-9]{0,30})?$/;
const ID = /^[a-z][a-z0-9-]{0,30}$/;
const PROP = /^-?[a-z][a-z-]{1,30}$/;
const STYLE_PROPS = new Set([
  "color", "background-color", "background", "font-size", "font-weight", "font-family", "font-style", "line-height", "letter-spacing", "text-align", "text-transform",
  "padding", "padding-top", "padding-bottom", "padding-left", "padding-right", "margin", "margin-top", "margin-bottom", "margin-left", "margin-right", "gap",
  "border-radius", "border", "border-color", "border-width", "box-shadow", "opacity", "display", "width", "max-width", "min-height", "height",
  "justify-content", "align-items", "flex-direction", "transform", "filter", "backdrop-filter", "object-fit", "object-position",
]);

/** A link the page may render: same-site paths, anchors, https and mail. Anything else becomes "#". */
export function safeHref(v: string | undefined) {
  const s = (v ?? "").trim();
  return /^(\/(?!\/)|#|https:\/\/|mailto:)/i.test(s) ? s : "#";
}
/** A picture address: same-site paths or https. */
export function safeSrc(v: string | undefined) {
  const s = (v ?? "").trim();
  return /^(\/(?!\/)|https:\/\/)/i.test(s) ? s : "";
}
const safeValue = (v: unknown) => (typeof v === "string" && v.length <= 200 && !/[<>{};\\]|\/\*|url\s*\(|expression|@import/i.test(v) ? v.trim() : null);

/** Keeps only a well-formed document: known types, plain-string props, whitelisted style properties and values. */
export function sanitizeDoc(input: unknown): HomeDoc | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Partial<HomeDoc>;
  if (!Array.isArray(raw.sections) || raw.sections.length > 60) return null;
  const ids = new Set<string>();
  const sections: Section[] = [];
  for (const s of raw.sections) {
    if (!s || typeof s !== "object" || !SECTION_TYPES.includes(s.type) || typeof s.id !== "string" || !ID.test(s.id) || ids.has(s.id)) continue;
    ids.add(s.id);
    const props: Record<string, string> = {};
    for (const [k, v] of Object.entries(s.props ?? {})) if (/^[a-zA-Z][a-zA-Z0-9]{0,30}$/.test(k) && typeof v === "string" && v.length <= 5000) props[k] = v;
    sections.push({ id: s.id, type: s.type, hidden: s.hidden === true || undefined, props });
  }
  const styles: Styles = {};
  for (const [key, perBp] of Object.entries(raw.styles ?? {})) {
    if (!KEY.test(key) || !perBp || typeof perBp !== "object") continue;
    for (const bp of BPS) {
      const decl = (perBp as Styles[string])[bp];
      if (!decl || typeof decl !== "object") continue;
      for (const [prop, val] of Object.entries(decl)) {
        const v = safeValue(val);
        if (!PROP.test(prop) || !STYLE_PROPS.has(prop) || !v) continue;
        ((styles[key] ??= {})[bp] ??= {})[prop] = v;
      }
    }
  }
  return { updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : new Date(0).toISOString(), sections, styles };
}

/** The style overrides as CSS. Desktop is the base; tablet and phone narrow it down. Keys and values are sanitized first. */
export function compileStyles(styles: Styles) {
  const media: Record<Bp, string> = { desktop: "", tablet: "@media (max-width: 1023px)", phone: "@media (max-width: 639px)" };
  return BPS.map((bp) => {
    const rules = Object.entries(styles)
      .map(([key, per]) => {
        const decl = per[bp];
        if (!decl || !KEY.test(key)) return "";
        const body = Object.entries(decl).map(([p, v]) => `${p}:${v} !important`).join(";");
        return body ? `[data-ek="${key}"]{${body}}` : "";
      })
      .join("");
    return rules && media[bp] ? `${media[bp]}{${rules}}` : rules;
  }).join("");
}

/** A new id for a copy or a new section of this type. */
export function newId(type: SectionType, taken: string[]) {
  for (let i = 2; ; i++) if (!taken.includes(`${type}-${i}`)) return `${type}-${i}`;
}
