<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Studio website (`/studio`)

This section is for any coding agent (opencode, Codex, Claude Code) changing the uniDev Studio page.

### Run it and see changes live

1. `npm run dev`, then open `http://localhost:3000/studio`. Saved files update the page without a reload.
2. In dev, a **Live edit** button sits at the bottom right. It changes the gradient (colours, density, strength, speed, brightness, camera) and the page look (accent, text, muted, card colour, sheet opacity, corner radius, floating icons) in the browser, with contrast checks.
3. To keep panel changes: click **Copy for site-config.ts** and paste over `GRADIENT` and `THEME` in `components/studio/site-config.ts`. Panel values live only in that browser until then. Production never shows the panel.

### Where to change what

| To change | Edit |
|---|---|
| Any words, prices, plans, FAQ, gallery images, steps, hero examples, chips, floating icons, gradient, colours, radius | `components/studio/site-config.ts` (start here; most edits need nothing else) |
| Layout and styles | `app/studio/studio.css` (theme values arrive as CSS variables: `--accent`, `--text`, `--muted`, `--surface`, `--sheet-a`, `--r-sheet`, `--r-lg`, `--r-md`, `--r-sm`) |
| Page section order and markup | `app/studio/page.tsx` |
| Header and footer | `app/studio/layout.tsx` |
| Hero (prompt box, Uni, typing examples) | `components/studio/PromptHero.tsx` |
| Pricing cards and the yearly/monthly toggle | `components/studio/StudioPricing.tsx` |
| The shader itself | `components/studio/LilacShader.tsx` (own three.js shader; do not install `@shadergradient/react`, it breaks with three 0.187) |
| Scroll reveals | `components/studio/StudioReveals.tsx` (`data-reveal`, `data-stagger`, `data-spread` on any element) |
| Gallery screenshots | `public/studio/made/*.webp` |

Floating icons use `simple-icons`: import the icon in `site-config.ts` (for example `siVercel`) and add a tile to `FLOATING`. Never `import * from "simple-icons"` (it bundles thousands of icons).

### Rules

- **Text never sits on the bare gradient.** Neither white nor ink reaches 4.5:1 on all its colours. Text goes on the white sheets (opacity 0.9 or more), the hero veil, or a white chip.
- Contrast: body text 4.5:1, white on the accent 4.5:1. The Live edit panel shows both.
- One WebGL canvas only (the page background). Phones, reduced motion, Save-Data and 4-core devices get a still frame; keep that.
- Respect `prefers-reduced-motion` for any new animation.
- Prices on the page are not connected to checkout yet; "Get Pro" and "Get Max" go to `/login`. Polar is the only payment gateway. Do not create, change or delete anything in the live Polar account.
- Never commit `.env.local` or any key.
- Before you finish: `npx tsc --noEmit -p .` and `npx eslint app/studio components/studio` must be clean, and check the page at 1280px and 375px wide (no horizontal scroll).
