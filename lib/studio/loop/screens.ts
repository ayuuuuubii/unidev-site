/**
 * LOOP engine, screens. Six screen templates (welcome, home, list, detail, form, profile) written as complete HTML
 * documents that follow the same rules as the AI-made screens (SCREEN_RULES in ../pipeline.ts): 390×844, plan
 * tokens as CSS variables, a status bar, the tab bar, data-goto links for the prototype, and Android overrides
 * under [data-os="android"]. Three layout styles keep apps from looking alike.
 */
import type { Content, Kind } from "./content";
import type { Look } from "./design";

export type ScreenRef = { id: string; title: string };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const PATHS: Record<string, string> = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  bag: '<path d="M5 8h14l-1 13H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4l2-2Z"/><path d="M10 21h4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z"/>',
  bowl: '<path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19"/>',
  plane: '<path d="M2 13l20-8-6 15-4-6-10-1Z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
};
const icon = (name: string, size = 22, extra = "") => `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${PATHS[name] ?? PATHS.grid}</svg>`;

const KIND_ICON: Record<Kind, string> = { food: "bowl", fitness: "bolt", shop: "bag", bank: "card", travel: "plane", booking: "calendar", ai: "spark", general: "grid" };
const TAB_ICONS: Record<Kind, [string, string, string, string]> = {
  food: ["home", "search", "bag", "user"], fitness: ["bolt", "grid", "clock", "user"], shop: ["home", "search", "bag", "user"],
  bank: ["home", "clock", "card", "user"], travel: ["search", "plane", "heart", "user"], booking: ["home", "search", "calendar", "user"],
  ai: ["spark", "clock", "bell", "user"], general: ["home", "grid", "heart", "user"],
};

/** A drawn picture for an item: soft shapes in the palette, with the app's icon. No external images. */
function art(look: Look, kind: Kind, n: number, cls = "art") {
  const t = look.tokens;
  const angle = (n * 47 + look.seed) % 360;
  const a = n % 2 ? t.accent : t.primary;
  const b = n % 2 ? t.primary : t.accent;
  return `<div class="${cls}" style="background:linear-gradient(${angle}deg, color-mix(in srgb, ${a} 78%, ${t.surface}), color-mix(in srgb, ${b} 55%, ${t.surface}))"><span class="blob" style="left:${(n * 23) % 60}%;top:${(n * 37) % 50}%"></span><span class="art-ic">${icon(KIND_ICON[kind], 30)}</span></div>`;
}

function head(look: Look, title: string) {
  const t = look.tokens;
  const fam = (f: string) => f.replace(/ /g, "+");
  const fonts = t.displayFont === t.textFont ? `family=${fam(t.displayFont)}:wght@400;500;600;700;800` : `family=${fam(t.displayFont)}:wght@500;600;700;800&family=${fam(t.textFont)}:wght@400;500;600;700`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${fonts}&display=swap">
<style>
:root{--bg:${t.bg};--surface:${t.surface};--ink:${t.ink};--muted:${t.muted};--primary:${t.primary};--on-primary:${t.onPrimary};--accent:${t.accent};--line:${t.line};--radius:${t.radius}px;--display:'${t.displayFont}',system-ui,sans-serif;--text:'${t.textFont}',system-ui,sans-serif}
*{box-sizing:border-box;margin:0;padding:0}
body{width:390px;height:844px;overflow:hidden;background:var(--bg);color:var(--ink);font-family:var(--text);font-size:15px;line-height:1.4;position:relative;-webkit-font-smoothing:antialiased}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
.ic{display:block;flex:none}
.status{position:absolute;top:0;left:0;right:0;height:54px;display:flex;align-items:center;justify-content:space-between;padding:14px 30px 0 34px;font-size:15px;font-weight:600;z-index:5}
.status .sys{display:flex;gap:6px;align-items:center}
.status .bars{display:flex;gap:2px;align-items:flex-end}.status .bars i{width:3px;background:var(--ink);border-radius:1px}
.status .bat{width:24px;height:12px;border:1.5px solid var(--ink);border-radius:4px;padding:1.5px}.status .bat b{display:block;height:100%;width:72%;background:var(--ink);border-radius:1.5px}
.home-ind{position:absolute;bottom:8px;left:50%;width:134px;height:5px;margin-left:-67px;border-radius:3px;background:var(--ink);opacity:.85;z-index:6}
.page{position:absolute;top:54px;left:0;right:0;bottom:34px;overflow:hidden;padding:0 20px}
.page.with-tabs{bottom:96px}
h1,h2,h3{font-family:var(--display);letter-spacing:-.02em;line-height:1.12}
h1{font-size:30px;font-weight:700}h2{font-size:21px;font-weight:700}h3{font-size:16px;font-weight:600}
.muted{color:var(--muted)}.small{font-size:13px}
.bar{display:flex;align-items:center;justify-content:space-between;height:52px}
.bar.center h2{position:absolute;left:0;right:0;text-align:center;font-size:17px;pointer-events:none}
.iconbtn{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--surface);border:1px solid var(--line)}
.btn{display:flex;align-items:center;justify-content:center;gap:8px;height:54px;border-radius:calc(var(--radius) + 6px);background:var(--primary);color:var(--on-primary);font-weight:700;font-size:16px;width:100%}
.btn.ghost{background:transparent;color:var(--ink);border:1px solid var(--line)}
.chips{display:flex;gap:8px;overflow:hidden;margin:14px -20px 0;padding:0 20px}
.chip{flex:none;height:36px;padding:0 15px;border-radius:999px;border:1px solid var(--line);background:var(--surface);display:flex;align-items:center;font-size:14px;font-weight:500}
.chip.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.art{position:relative;overflow:hidden;border-radius:var(--radius);color:var(--on-primary)}
.art .blob{position:absolute;width:70%;aspect-ratio:1;border-radius:50%;background:color-mix(in srgb, var(--surface) 30%, transparent)}
.art .art-ic{position:absolute;right:12px;bottom:12px;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb, var(--ink) 22%, transparent);color:#fff}
.tag{display:inline-flex;align-items:center;height:22px;padding:0 9px;border-radius:999px;font-size:11.5px;font-weight:600;background:color-mix(in srgb, var(--accent) 26%, var(--surface));color:var(--ink)}
.row{display:flex;align-items:center;gap:14px;padding:12px 0;border-bottom:1px solid var(--line);min-height:64px}
.row:last-child{border-bottom:0}
.row .thumb{width:56px;height:56px;flex:none}
.row .grow{flex:1;min-width:0}.row .grow h3,.row .grow p{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.card{background:var(--surface);border:1px solid var(--line);border-radius:calc(var(--radius) + 4px)}
.field{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:10px 14px;min-height:58px;display:flex;flex-direction:column;justify-content:center}
.field label{font-size:12px;color:var(--muted);font-weight:500}.field span{font-weight:600}
.tabs{position:absolute;left:0;right:0;bottom:0;height:96px;padding:8px 10px 34px;display:flex;background:color-mix(in srgb, var(--surface) 92%, transparent);border-top:1px solid var(--line);z-index:4}
.tabs a{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:11px;font-weight:600;color:var(--muted);text-decoration:none;min-height:48px}
.tabs a[aria-current="page"]{color:var(--primary)}
.tabs .pill{display:grid;place-items:center;width:56px;height:30px;border-radius:15px}
[data-os="android"] .status{padding:12px 24px 0 26px;font-size:14px;font-weight:500}
[data-os="android"] .bar.center h2{position:static;text-align:left;margin-left:12px;font-size:20px;flex:1}
[data-os="android"] .iconbtn{width:48px;height:48px;border:0;background:transparent}
[data-os="android"] .btn{border-radius:999px;height:56px}
[data-os="android"] .tabs{height:100px;padding-top:12px;background:color-mix(in srgb, var(--primary) 7%, var(--surface));border-top:0}
[data-os="android"] .tabs a{font-size:12px;font-weight:500;color:var(--ink)}
[data-os="android"] .tabs a[aria-current="page"] .pill{background:color-mix(in srgb, var(--primary) 20%, var(--surface));color:var(--ink)}
[data-os="android"] .tabs a[aria-current="page"]{color:var(--ink);font-weight:700}
[data-os="android"] .home-ind{width:108px;margin-left:-54px;height:4px}
[data-os="android"] h1{letter-spacing:0}
`;
}

const status = () => `<div class="status" aria-hidden="true"><span>9:41</span><span class="sys"><span class="bars"><i style="height:5px"></i><i style="height:7px"></i><i style="height:9px"></i><i style="height:11px"></i></span><span class="bat"><b></b></span></span></div>`;

function tabs(c: Content, kind: Kind, refs: ScreenRef[], current: number) {
  const targets = [refs[1]!, refs[2]!, refs[4]!, refs[5]!];
  return `<nav class="tabs" aria-label="Main">${c.tabs.map((label, i) => `<a href="#" data-goto="${targets[i]!.id}"${i === current ? ' aria-current="page"' : ""}><span class="pill">${icon(TAB_ICONS[kind][i]!, 22)}</span>${esc(label)}</a>`).join("")}</nav>`;
}

function doc(look: Look, title: string, css: string, body: string) {
  return `${head(look, title)}${css}</style></head><body>${status()}${body}<div class="home-ind" aria-hidden="true"></div></body></html>`;
}

/* 1. Welcome */
function welcome(c: Content, kind: Kind, look: Look, refs: ScreenRef[]) {
  const t = look.tokens;
  const css = `.hero{position:absolute;top:0;left:0;right:0;height:500px;overflow:hidden;background:linear-gradient(160deg, ${t.primary}, color-mix(in srgb, ${t.primary} 55%, ${t.accent}))}
.hero .ring{position:absolute;border-radius:50%;border:1.5px solid color-mix(in srgb, ${t.onPrimary} 30%, transparent)}
.hero .big{position:absolute;left:50%;top:210px;width:132px;height:132px;margin-left:-66px;border-radius:38%;background:color-mix(in srgb, ${t.onPrimary} 16%, transparent);display:grid;place-items:center;color:${t.onPrimary}}
.brand{position:absolute;top:70px;left:24px;color:${t.onPrimary};font-family:var(--display);font-weight:800;font-size:22px;letter-spacing:-.02em}
.sheet{position:absolute;left:0;right:0;bottom:0;top:448px;background:var(--bg);border-radius:30px 30px 0 0;padding:34px 24px 0}
.sheet h1{font-size:28px}.sheet p{margin-top:12px;font-size:16px}
.actions{position:absolute;left:24px;right:24px;bottom:58px;display:flex;flex-direction:column;gap:10px}
.dots{display:flex;gap:6px;margin-top:20px}.dots i{width:8px;height:8px;border-radius:4px;background:var(--line)}.dots i:first-child{width:22px;background:var(--primary)}
.status{color:${t.onPrimary}}.status .bars i{background:${t.onPrimary}}.status .bat{border-color:${t.onPrimary}}.status .bat b{background:${t.onPrimary}}`;
  const body = `<div class="hero" aria-hidden="true"><span class="ring" style="width:420px;height:420px;left:-120px;top:60px"></span><span class="ring" style="width:300px;height:300px;left:150px;top:-60px"></span><span class="ring" style="width:220px;height:220px;left:40px;top:170px"></span><div class="big">${icon(KIND_ICON[kind], 64)}</div></div>
<div class="brand">${esc(c.appName)}</div>
<main class="sheet"><h1>${esc(c.welcome.title)}</h1><p class="muted">${esc(c.welcome.body)}</p><div class="dots" aria-hidden="true"><i></i><i></i><i></i></div></main>
<div class="actions"><button class="btn" data-goto="${refs[1]!.id}">${esc(c.welcome.cta)}</button><button class="btn ghost" data-goto="${refs[1]!.id}">${esc(c.welcome.secondary)}</button></div>`;
  return doc(look, refs[0]!.title, css, body);
}

/* 2. Home */
function home(c: Content, kind: Kind, look: Look, refs: ScreenRef[]) {
  const top = `<div class="bar"><div><p class="muted small">${esc(c.home.greeting)}</p><h2>${esc(c.home.title)}</h2></div><button class="iconbtn" aria-label="Notifications">${icon("bell", 20)}</button></div>`;
  const chips = `<div class="chips">${c.home.chips.map((x, i) => `<span class="chip${i === 0 ? " on" : ""}">${esc(x)}</span>`).join("")}</div>`;
  let css = "", main = "";
  if (look.style === "cards") {
    css = `.hl{margin-top:16px;padding:16px 18px;display:flex;justify-content:space-between;align-items:center;background:var(--primary);color:var(--on-primary);border-radius:calc(var(--radius) + 6px)}
.hl .v{font-family:var(--display);font-size:20px;font-weight:700}.hl .lab{font-size:12.5px;opacity:.85}
.carousel{display:flex;gap:12px;margin:12px -20px 0;padding:0 20px;overflow:hidden}
.carousel .item{flex:none;width:200px}.carousel .art{height:150px}
.carousel h3{margin-top:10px}.sec{display:flex;justify-content:space-between;align-items:baseline;margin-top:22px}`;
    main = `${top}<div class="hl"><div><p class="lab">${esc(c.home.highlight.label)}</p><p class="v">${esc(c.home.highlight.value)}</p></div><span class="small" style="font-weight:600">${esc(c.home.highlight.note)}</span></div>${chips}
<div class="sec"><h2>${esc(c.home.section)}</h2><span class="small muted">See all</span></div>
<div class="carousel">${c.items.slice(0, 3).map((it, i) => `<a class="item" href="#" data-goto="${refs[3]!.id}" style="color:inherit;text-decoration:none">${art(look, kind, i)}<h3>${esc(it.title)}</h3><p class="small muted">${esc(it.subtitle)} · ${esc(it.meta)}</p></a>`).join("")}</div>
<div class="row" data-goto="${refs[3]!.id}" style="margin-top:10px">${art(look, kind, 4, "art thumb")}<div class="grow"><h3>${esc(c.items[3]!.title)}</h3><p class="small muted">${esc(c.items[3]!.subtitle)}</p></div><strong>${esc(c.items[3]!.meta)}</strong></div>`;
  } else if (look.style === "editorial") {
    css = `.lead{margin-top:10px}.lead h1{font-size:40px;line-height:1.02}.lead .art{height:230px;margin-top:16px}
.meta{display:flex;justify-content:space-between;margin-top:12px;padding-bottom:12px;border-bottom:1px solid var(--ink)}
.num{font-family:var(--display);font-size:22px;font-weight:700;width:30px;color:var(--primary)}`;
    main = `${top}<div class="lead"><p class="tag">${esc(c.home.highlight.label)} · ${esc(c.home.highlight.value)}</p><a href="#" data-goto="${refs[3]!.id}" style="color:inherit;text-decoration:none">${art(look, kind, 0)}</a><div class="meta"><h3>${esc(c.items[0]!.title)}</h3><span class="small muted">${esc(c.items[0]!.meta)}</span></div></div>
${c.items.slice(1, 4).map((it, i) => `<div class="row" data-goto="${refs[3]!.id}"><span class="num">0${i + 2}</span><div class="grow"><h3>${esc(it.title)}</h3><p class="small muted">${esc(it.subtitle)}</p></div><span class="small" style="font-weight:600">${esc(it.meta)}</span></div>`).join("")}`;
  } else {
    css = `.bento{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}
.tile{background:var(--surface);border:1px solid var(--line);border-radius:calc(var(--radius) + 4px);padding:14px;min-height:108px;display:flex;flex-direction:column;justify-content:space-between;color:inherit;text-decoration:none}
.tile.hero{grid-column:span 2;background:var(--primary);color:var(--on-primary);border:0;min-height:132px}
.tile.hero .v{font-family:var(--display);font-size:30px;font-weight:700}
.tile .v{font-family:var(--display);font-size:19px;font-weight:700}
.tile.acc{background:color-mix(in srgb, var(--accent) 30%, var(--surface))}
.bar-chart{display:flex;gap:5px;align-items:flex-end;height:38px}.bar-chart i{flex:1;border-radius:3px;background:color-mix(in srgb, var(--on-primary) 45%, transparent)}.bar-chart i:last-child{background:var(--on-primary)}`;
    const hs = [14, 22, 18, 30, 24, 34, 38];
    main = `${top}<div class="bento"><div class="tile hero"><p class="small" style="opacity:.85">${esc(c.home.highlight.label)}</p><div style="display:flex;justify-content:space-between;align-items:flex-end"><div><p class="v">${esc(c.home.highlight.value)}</p><p class="small" style="opacity:.85">${esc(c.home.highlight.note)}</p></div><div class="bar-chart" style="width:120px" aria-hidden="true">${hs.map((h) => `<i style="height:${h}px"></i>`).join("")}</div></div></div>
${c.items.slice(0, 4).map((it, i) => `<a class="tile${i === 1 ? " acc" : ""}" href="#" data-goto="${refs[3]!.id}"><span style="color:var(--primary)">${icon(TAB_ICONS[kind][i % 4]!, 22)}</span><div><p class="v">${esc(it.meta)}</p><p class="small muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(it.title)}</p></div></a>`).join("")}</div>${chips}`;
  }
  return doc(look, refs[1]!.title, css, `<main class="page with-tabs">${main}</main>${tabs(c, kind, refs, 0)}`);
}

/* 3. List / browse */
function list(c: Content, kind: Kind, look: Look, refs: ScreenRef[]) {
  const css = `.searchbox{display:flex;align-items:center;gap:10px;height:48px;padding:0 14px;border-radius:calc(var(--radius) + 4px);background:var(--surface);border:1px solid var(--line);color:var(--muted);margin-top:4px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px}.grid .art{height:132px}.grid a{color:inherit;text-decoration:none}.grid h3{margin-top:8px;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cnt{margin-top:16px}.list{margin-top:4px}.list .card{padding:10px;display:flex;gap:12px;align-items:center;margin-top:10px}`;
  const items = c.items;
  let body = "";
  if (look.style === "bento") {
    body = `<div class="grid">${items.slice(0, 4).map((it, i) => `<a href="#" data-goto="${refs[3]!.id}">${art(look, kind, i + 1)}<h3>${esc(it.title)}</h3><p class="small muted">${esc(it.meta)}</p></a>`).join("")}</div>`;
  } else if (look.style === "cards") {
    body = `<p class="small muted cnt">${items.length * 6} results</p><div class="list">${items.map((it, i) => `<div class="card" data-goto="${refs[3]!.id}">${art(look, kind, i, "art thumb")}<div class="grow" style="flex:1;min-width:0"><h3 style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(it.title)}</h3><p class="small muted">${esc(it.subtitle)}</p><span class="tag" style="margin-top:4px">${esc(it.tag)}</span></div><strong class="small">${esc(it.meta)}</strong></div>`).join("")}</div>`;
  } else {
    body = `<div style="margin-top:12px">${items.map((it, i) => `<div class="row" data-goto="${refs[3]!.id}">${art(look, kind, i, "art thumb")}<div class="grow"><p class="small muted">${esc(it.tag)}</p><h3>${esc(it.title)}</h3><p class="small muted">${esc(it.subtitle)}</p></div><span style="font-weight:700">${esc(it.meta)}</span></div>`).join("")}</div>`;
  }
  const main = `<div class="bar"><h2>${esc(c.list.title)}</h2><button class="iconbtn" aria-label="Filters">${icon("filter", 20)}</button></div>
<div class="searchbox">${icon("search", 20)}<span>${esc(c.list.search)}</span></div>
<div class="chips">${c.list.filters.map((x, i) => `<span class="chip${i === 0 ? " on" : ""}">${esc(x)}</span>`).join("")}</div>${body}`;
  return doc(look, refs[2]!.title, css, `<main class="page with-tabs">${main}</main>${tabs(c, kind, refs, 1)}`);
}

/* 4. Detail */
function detail(c: Content, kind: Kind, look: Look, refs: ScreenRef[]) {
  const it = c.items[0]!;
  const css = `.top{position:absolute;top:0;left:0;right:0;height:380px}.top .art{height:100%;border-radius:0}.top .art .art-ic{right:auto;bottom:auto;left:50%;top:150px;width:96px;height:96px;margin-left:-48px}.top .art .art-ic svg{width:48px;height:48px}
.nav{position:absolute;top:58px;left:16px;right:16px;display:flex;justify-content:space-between;z-index:3}
.nav .iconbtn{background:color-mix(in srgb, var(--surface) 88%, transparent);border:0}
.body{position:absolute;top:350px;left:0;right:0;bottom:0;background:var(--bg);border-radius:28px 28px 0 0;padding:26px 22px 0}
.facts{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:18px}.facts div{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:10px 12px}
.facts b{display:block;font-size:15px}.facts span{font-size:12px;color:var(--muted)}
.price{flex:none;font-family:var(--display);font-size:20px;font-weight:700;color:var(--primary)}
.cta{position:absolute;left:22px;right:22px;bottom:52px;display:flex;gap:12px;align-items:center}
.cta .btn{flex:1}`;
  const body = `<div class="top" aria-hidden="true">${art(look, kind, 2)}</div>
<div class="nav"><button class="iconbtn" aria-label="Back" data-goto="back">${icon("back", 20)}</button><button class="iconbtn" aria-label="Save">${icon("heart", 20)}</button></div>
<main class="body"><span class="tag">${esc(it.tag)}</span><h1 style="font-size:27px;margin-top:10px">${esc(it.title)}</h1>
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-top:4px"><p class="muted">${esc(it.subtitle)}</p><span class="price">${esc(it.meta)}</span></div><p style="margin-top:14px">${esc(c.detail.description)}</p>
<div class="facts">${c.detail.facts.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("")}</div></main>
<div class="cta"><button class="iconbtn" aria-label="Share" style="width:54px;height:54px">${icon("plus", 22)}</button><button class="btn" data-goto="${refs[4]!.id}">${esc(c.detail.cta)}</button></div>`;
  return doc(look, refs[3]!.title, css, body);
}

/* 5. Form / checkout */
function form(c: Content, kind: Kind, look: Look, refs: ScreenRef[]) {
  const css = `.fields{display:flex;flex-direction:column;gap:10px;margin-top:8px}
.sum{margin-top:16px;padding:6px 16px}.sum .l{display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--line);font-size:14px}.sum .l:last-child{border:0}
.total{display:flex;justify-content:space-between;align-items:baseline;margin-top:14px}.total b{font-family:var(--display);font-size:24px}
.go{position:absolute;left:20px;right:20px;bottom:110px;width:auto}`;
  const main = `<div class="bar center"><button class="iconbtn" aria-label="Back" data-goto="back">${icon("back", 20)}</button><h2>${esc(c.form.title)}</h2><span style="width:44px"></span></div>
<div class="fields">${c.form.fields.map(([k, v]) => `<div class="field"><label>${esc(k)}</label><span>${esc(v)}</span></div>`).join("")}</div>
<div class="card sum">${c.form.lines.map(([k, v]) => `<div class="l"><span class="muted">${esc(k)}</span><span>${esc(v)}</span></div>`).join("")}</div>
<div class="total"><span class="muted">${esc(c.form.total[0])}</span><b>${esc(c.form.total[1])}</b></div>`;
  return doc(look, refs[4]!.title, css, `<main class="page with-tabs">${main}</main><button class="btn go" data-goto="${refs[5]!.id}">${icon("check", 20)}${esc(c.form.cta)}</button>${tabs(c, kind, refs, 2)}`);
}

/* 6. Profile / settings */
function profile(c: Content, kind: Kind, look: Look, refs: ScreenRef[]) {
  const initials = c.profile.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const css = `.me{display:flex;align-items:center;gap:14px;margin-top:6px}
.avatar{width:68px;height:68px;border-radius:50%;display:grid;place-items:center;background:var(--primary);color:var(--on-primary);font-family:var(--display);font-weight:700;font-size:24px}
.stats{display:grid;grid-template-columns:repeat(3,1fr);margin-top:18px}.stats div{text-align:center;padding:12px 0}.stats div+div{border-left:1px solid var(--line)}
.stats b{display:block;font-family:var(--display);font-size:20px}.stats span{font-size:12.5px;color:var(--muted)}
.menu{margin-top:16px;padding:0 16px}.menu .row{min-height:54px;padding:8px 0}.menu .row:last-child{color:var(--primary);font-weight:600}`;
  const main = `<div class="bar"><h2>${esc(refs[5]!.title)}</h2><button class="iconbtn" aria-label="Settings">${icon("grid", 20)}</button></div>
<div class="me"><div class="avatar" aria-hidden="true">${esc(initials)}</div><div><h2>${esc(c.profile.name)}</h2><p class="muted small">${esc(c.profile.handle)}</p></div></div>
<div class="card stats">${c.profile.stats.map(([k, v]) => `<div><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join("")}</div>
<div class="card menu">${c.profile.rows.map((r) => `<div class="row"><span class="grow">${esc(r)}</span>${icon("chevron", 18)}</div>`).join("")}</div>`;
  return doc(look, refs[5]!.title, css, `<main class="page with-tabs">${main}</main>${tabs(c, kind, refs, 3)}`);
}

export function renderScreens(c: Content, kind: Kind, look: Look, refs: ScreenRef[]) {
  return [welcome, home, list, detail, form, profile].map((fn, i) => ({ id: refs[i]!.id, title: refs[i]!.title, html: fn(c, kind, look, refs) }));
}
