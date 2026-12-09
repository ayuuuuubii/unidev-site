<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Studio website (`/studio`)

This section is for any coding agent (opencode, Codex, Claude Code) changing the uniDev Studio page.

### Run it and see changes live

1. `npm run dev`, then open `http://localhost:3000` (any page; the studio is `/studio`). Saved files update the page without a reload.
2. **Edit page** (bottom left, every page, dev only): pick any element, then
   - **Text**: change the words. The panel finds the text in `app/`, `components/` or `lib/` and rewrites that file. Text that comes from the database (products, prices) or is written in several places cannot be changed here: use Ask AI.
   - **Style**: colour, background, font size and weight, line height, spacing, radius, border, shadow, size, opacity, hide. Apply to all similar elements or only this one, for all screens or phones only. Saved as overrides in `app/live-edit.css` and `app/live-edit-phone.css`.
   - **Image**: pick a picture and choose a new file. It is saved in `public/uploads/` and the code points to it.
   - **Ask AI**: describe the change; copies a prompt with the page, the element's selector and the likely files, for opencode, Codex or Claude Code.
   - **Undo** (arrow at the top) puts the last changed file back. Every save is a real file change: review the diff and commit.
3. **Live edit** (bottom right, `/studio` only): the shader gradient and the studio theme with contrast checks. To keep its values, click **Copy for site-config.ts** and paste over `GRADIENT` and `THEME` in `components/studio/site-config.ts`.
4. Production never shows either panel, and `app/api/dev-edit` answers 404 outside `next dev` on localhost.

### Where to change what

| To change | Edit |
|---|---|
| Any words, prices, plans, FAQ, gallery images, steps, hero examples, chips, floating icons, gradient, colours, radius | `components/studio/site-config.ts` (start here; most edits need nothing else) |
| Small style overrides made with Edit page | `app/live-edit.css`, `app/live-edit-phone.css` (when one grows, move its rules into the page's own CSS) |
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
