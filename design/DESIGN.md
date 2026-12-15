# uniDev redesign: design brief

The one document every page, every prototype and every helper (Gemini, ChatGPT) follows.
Inspired by the energy of gsap.com (huge type, things that move with purpose, scroll that tells a story),
never copying its look. Our own signature is LOOP, the pixel sloth, and pixels.

## 1. Idea in one line
A white, calm product site where LOOP and a few amber pixels bring every page to life.

## 2. Colour
White dominates. Black is for type and a few strong blocks. LOOP amber is the only accent.

| Token | Hex | Use |
|---|---|---|
| `--u-white` | `#FFFFFF` | Page background, almost everywhere |
| `--u-paper` | `#FAF8F4` | Alternate section background, cards on white |
| `--u-line` | `#E9E6E0` | Borders, dividers |
| `--u-ink` | `#0E0E12` | All text, primary buttons, the one dark block per page |
| `--u-ink-2` | `#5C5C66` | Secondary text (6.6:1 on white) |
| `--u-amber` | `#E8A850` | LOOP amber: fills only (chips, highlights, pixels, button hover). Never text on white (2.1:1) |
| `--u-amber-hi` | `#F8C870` | Light amber: highlight glow, pixel light side |
| `--u-amber-ink` | `#8A5300` | Amber when it must be text on white (links, small labels): 6.3:1 |
| `--u-amber-tint` | `#FFF4DF` | Soft amber background behind a callout |

Rules:
- On amber, text is always `--u-ink` (9.3:1).
- At most one black block per page (for example the agent section or the footer), never two in a row.
- No other colours in the interface. Colour in a page comes only from product images (the apps, the library).

## 3. Type
- Headlines: Archivo, widened (`font-stretch: 112%–125%`), weight 700–800, tight tracking (-0.03em), line-height 0.95.
  Hero size: `clamp(56px, 11vw, 168px)`. Section titles: `clamp(36px, 6vw, 88px)`.
- Text: Inter 16–18px, line-height 1.55, `--u-ink-2` for long text.
- No pixel font: LOOP labels use Inter like the rest of the site
  ("LOOP says…", step numbers). Never for sentences.
- Highlight chips: a word in a headline sits on an amber block, slightly rotated (-2° to 2°), black text.

## 4. LOOP and pixels: our signature
- LOOP (public/studio/loop, 8 states: hello, thinking, eureka, coding, bug, sleep, cool, victory) appears on every page,
  small, reacting to what happens: hello on arrival, thinking while something loads, victory after an action.
- Pixels: square amber dots (8–12px) that gather into shapes (a phone, a word, LOOP) and scatter on scroll.
  They replace gsap.com's 3D shapes. Square, flat, amber, ink or white: never gradients.
- LOOP never covers content or a button, never blocks a click, and has a "hide LOOP" option in the account.

## 5. Motion
Library: GSAP 3 + ScrollTrigger + SplitText (+ Flip for layout changes), through `@gsap/react` `useGSAP`.
- Hero: the headline builds letter by letter (SplitText), one word flips into an amber chip, LOOP waves.
- Scroll: one pinned story section per page at most; others reveal with a short rise (y 24px, 0.6s).
- Eases: `power3.out` for entries, `power2.inOut` for movement, `expo.out` for chips. Durations 0.4–0.9s.
- Hover: buttons scale 0.98 on press; links get an amber underline that grows from the left.
- Performance: animate only transform and opacity; no layout properties; 60 fps on a mid phone.
- `prefers-reduced-motion`: no letter animation, no pinning, no pixel scatter; simple fades only; LOOP shows a still frame.

## 6. Layout
- Max width 1240px, gutters 24px (phone) / 48px (desktop). Sections 120–180px tall gaps on desktop, 72–96px on phone.
- Radius: 20px cards, 999px buttons and chips. Shadows: almost none; separate with `--u-line` and `--u-paper`.
- Phone first: every section is designed at 390px wide first, then desktop.

## 7. Components (shared by every page)
Header (white, thin line under it, black CTA), footer (the one black block if the page has none), button (black pill,
amber on hover), chip (amber, rotated), card (white on paper, line border), phone frame (for app screens),
LOOP corner (fixed bottom right, 64px), pixel field (the background effect), section title (eyebrow in amber-ink + big title).

## 8. Pages
All pages move to this system. Order of work:
1. Home (/) — hero with the Studio prompt, the agent + uniDev section, Studio, mobile library, the 6 apps, pricing.
2. /claude (Use with AI), /designs and /product/[slug], /library and /library/mobile.
3. Studio (/studio, /studio/p/[id]) — the tool itself: calmer, motion only on LOOP and results.
4. Account (/account/*), auth (login, register…), cart and checkout, legal pages — the system's components, almost no motion.
5. Admin stays as it is (internal).

## 9. Never
Copy gsap.com's shapes, colours, copy or layout. Gradients. A second accent colour. Text on amber that isn't ink.
Animation that delays reading or clicking. Real brand logos in our own visuals.
