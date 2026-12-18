/**
 * Helpers that prepare a generated screen for a sandboxed frame: the platform (data-os on <html>) and our own small
 * scripts. Generated screens never carry scripts of their own (cleanHtml removes them); the frames run with scripts
 * allowed but without same-origin, so these scripts can only talk to the page through postMessage.
 */
export type OS = "ios" | "android";

/** Sets the platform on the screen's <html> tag, replacing any data-os the AI wrote itself (the first one would win). */
export function withOs(html: string, os: OS) {
  const tag = html.match(/<html\b[^>]*>/i);
  if (!tag) return `<html data-os="${os}">${html}</html>`;
  const clean = tag[0].replace(/\sdata-os\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  return html.replace(tag[0], clean.replace(/^<html/i, `<html data-os="${os}"`));
}

/** Adds a script just before </body>. */
export function withScript(html: string, script: string) {
  const at = html.search(/<\/body>/i);
  return at >= 0 ? html.slice(0, at) + script + html.slice(at) : html + script;
}

export type NavMap = { current: string; screens: { id: string; title: string; tab: string }[] };

/**
 * The prototype script: a tap on an element with data-goto (written by the AI) opens that screen, "back" goes back.
 * Apps made before data-goto still navigate: tab bar items open the screen of that tab, back arrows go back, and a
 * button whose text is a screen's title opens it. A tap on nothing linked briefly shows what can be tapped.
 */
export function navScript(map: NavMap) {
  const json = JSON.stringify(map).replace(/</g, "\\u003c");
  return String.raw`<script>(()=>{const M=${json};
const norm=t=>(t||"").replace(/\s+/g," ").trim().toLowerCase();
const ids=new Set(M.screens.map(s=>s.id));
const byTab=l=>{const s=M.screens.find(x=>x.tab&&x.tab!=="none"&&(norm(x.tab)===l||l.split(" ").includes(norm(x.tab))));return s&&s.id};
const byTitle=l=>{if(!l)return null;const s=M.screens.find(x=>norm(x.title)===l||norm(x.id)===l);return s&&s.id};
const label=e=>norm(e.getAttribute("aria-label")||e.innerText||e.textContent);
const barItem=el=>{const bar=el.closest("nav,[role=tablist],footer,[class*=tab-bar],[class*=tabbar],[class*=tabs]");if(bar&&bar!==el){let x=el;while(x.parentElement&&x.parentElement!==bar)x=x.parentElement;return x}
for(let x=el;x&&x.parentElement&&x.parentElement!==document.body;x=x.parentElement){const p=x.parentElement,r=p.getBoundingClientRect();if(r.top>690&&r.width>300&&p.children.length>=3)return x}return null};
const resolve=el=>{
const g=el.closest("[data-goto]");if(g){const v=g.getAttribute("data-goto");if(v==="back"||ids.has(v))return{el:g,to:v}}
const item=barItem(el);if(item){const t=byTab(label(item));if(t)return{el:item,to:t}}
const c=el.closest("a,button,[role=button],[role=tab],[role=link],li,[aria-current]")||el;if(c===document.body||c===document.documentElement)return null;
const l=label(c);const r=c.getBoundingClientRect();
if(/^(‹|<|←|❮|⟨)/.test(l)||/\b(back|retour|zurück|atrás)\b/.test(l)||(r.top<130&&r.left<90&&r.width<90&&(c.querySelector("svg")||c.tagName==="svg")&&l.length<3))return{el:c,to:"back"};
for(let x=c,i=0;x&&x!==document.body&&i<4;x=x.parentElement,i++){const lx=label(x);const t=byTitle(lx.replace(/^(‹|<|←)\s*/,""))||(M.screens.find(s=>s.title.length>=4&&lx.length<160&&lx.startsWith(norm(s.title)))||{}).id;if(t)return{el:x,to:t}}
return null};
const st=document.createElement("style");st.textContent="[data-uhint]{outline:2px solid rgba(255,122,26,.95)!important;outline-offset:2px;box-shadow:0 0 0 6px rgba(255,122,26,.18)!important}";document.head.appendChild(st);
document.addEventListener("click",e=>{const t=e.target instanceof Element?e.target:null;if(!t)return;if(t.closest("a"))e.preventDefault();
const r=resolve(t);if(r&&r.to!==M.current){e.preventDefault();parent.postMessage({uni:"goto",to:r.to},"*");return}
const spots=[...document.querySelectorAll("[data-goto],a,button,[role=button],[role=tab],li,nav>*,footer>*")].map(resolve).filter(x=>x&&x.to!==M.current).map(x=>x.el);
spots.forEach(x=>x.setAttribute("data-uhint",""));setTimeout(()=>spots.forEach(x=>x.removeAttribute("data-uhint")),700)},true);
})()</script>`;
}

/** What the prototype remembers between screens: the basket count and the liked items. */
/** One basket line: title, unit price (with extras), quantity, extras, the price text it came from, the picture style. */
export type ProtoItem = { t: string; p: number; q: number; x: string; tpl: string; img: string };
/** `seen`: screens already opened (the first open shows a splash or a short loading skeleton, later opens don't). */
export type ProtoState = { cart: number; likes: string[]; items: ProtoItem[]; seen: string[] };
export const EMPTY_STATE: ProtoState = { cart: 0, likes: [], items: [], seen: [] };

/**
 * The interaction script: makes the screen behave like a real app, on top of navigation. Filter pills, segmented
 * controls, sizes, days and time slots can be picked; hearts and switches toggle; quantity steppers change the total;
 * "add to basket" fills the basket badge; the chat sends messages; the filter button opens a sheet; text fields can
 * be typed in. The basket and likes are sent to the page ({uni:"state"}) so the next screen gets them back. Press
 * feedback follows the platform: scale 0.97 on buttons and cards, a highlight on list rows, under 150 ms.
 * Must be added before navScript: picking an option stops the tap there, so it never counts as navigation.
 */
export function uiScript(state: ProtoState, ctx: { app: string; screen: string }) {
  const json = JSON.stringify(state).replace(/</g, "\\u003c");
  const cj = JSON.stringify(ctx).replace(/</g, "\\u003c");
  return String.raw`<script>(()=>{const S=${json};const C=${cj};S.seen=Array.isArray(S.seen)?S.seen:[];
const save=()=>parent.postMessage({uni:"state",state:S},"*");
const st=document.createElement("style");st.textContent=` + "`" + String.raw`
.btn,.chip,.opt,.cat,.ccard,.tile,.iconbtn,.slot,.day,.bal-act,.seg span,.stat,.banner,.pplay,.qty button,.addon,.sw{transition:transform .14s cubic-bezier(.23,1,.32,1),background-color .18s ease,color .18s ease,border-color .18s ease,box-shadow .18s ease;-webkit-tap-highlight-color:transparent;cursor:pointer}
.btn:active,.chip:active,.opt:active,.cat:active,.ccard:active,.tile:active,.iconbtn:active,.slot:active,.day:active,.bal-act:active,.banner:active,.pplay:active,.qty button:active,.stat:active{transform:scale(.97)}
.row{transition:background-color .14s ease}.row:active,.addon:active{background:color-mix(in srgb,var(--ink) 6%,transparent)}
.u-toast{position:absolute;left:50%;top:60px;transform:translate(-50%,-12px) scale(.96);opacity:0;z-index:40;background:var(--ink);color:var(--bg);padding:10px 16px;border-radius:999px;font:600 14px/1.2 var(--text);white-space:nowrap;box-shadow:0 10px 30px rgb(0 0 0 / .22);transition:transform .26s cubic-bezier(.23,1,.32,1),opacity .2s ease;pointer-events:none}
.u-toast.on{opacity:1;transform:translate(-50%,0) scale(1)}
.u-badge{position:absolute;top:2px;right:2px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:var(--primary);color:var(--on-primary);font:700 11px/18px var(--text);text-align:center;box-shadow:0 0 0 2px var(--surface);transform:scale(0);transition:transform .3s cubic-bezier(.34,1.56,.64,1)}
.u-badge.on{transform:scale(1)}.tabs .pill{position:relative}
.u-pop{animation:u-pop .32s cubic-bezier(.34,1.56,.64,1)}@keyframes u-pop{40%{transform:scale(1.25)}}
.liked{color:#e5484d}.liked svg{fill:currentColor}
.u-scrim{position:absolute;inset:0;z-index:30;background:rgb(0 0 0 / .32);opacity:0;transition:opacity .22s ease}
.u-sheet{position:absolute;left:0;right:0;bottom:0;z-index:31;background:var(--bg);border-radius:min(var(--r3),28px) min(var(--r3),28px) 0 0;padding:10px var(--pad) 44px;transform:translateY(100%);transition:transform .32s cubic-bezier(.32,.72,0,1);display:flex;flex-direction:column;gap:14px;box-shadow:0 -10px 40px rgb(0 0 0 / .18)}
.u-sheet .grab{width:38px;height:5px;border-radius:3px;background:var(--line);align-self:center}
.u-open .u-scrim{opacity:1}.u-open .u-sheet{transform:none}
.field.err{border-color:#e5484d;box-shadow:0 0 0 4px rgb(229 72 77 / .14);animation:u-shake .32s cubic-bezier(.36,.07,.19,.97)}.field .u-err{color:#e5484d;font-size:12px;font-weight:600}@keyframes u-shake{25%{transform:translateX(-5px)}50%{transform:translateX(4px)}75%{transform:translateX(-2px)}}
.btn.u-busy{pointer-events:none;opacity:.9}.btn.u-busy::before{content:"";width:18px;height:18px;border-radius:50%;border:2.5px solid currentColor;border-right-color:transparent;animation:u-spin .7s linear infinite}@keyframes u-spin{to{transform:rotate(360deg)}}
.u-done{position:absolute;inset:0;z-index:50;background:var(--bg);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:40px;text-align:center;opacity:0;transition:opacity .25s ease}.u-done.on{opacity:1}
.u-done .ring{width:96px;height:96px;border-radius:50%;background:var(--primary);color:var(--on-primary);display:grid;place-items:center;transform:scale(.6);transition:transform .5s cubic-bezier(.34,1.56,.64,1)}.u-done.on .ring{transform:scale(1)}
.u-done svg path{stroke-dasharray:40;stroke-dashoffset:40;transition:stroke-dashoffset .45s cubic-bezier(.23,1,.32,1) .25s}.u-done.on svg path{stroke-dashoffset:0}.u-done h2{font-size:24px}.u-done p{color:var(--muted);max-width:260px}
.u-swipe{position:relative;overflow:hidden}.u-swipe .row{position:relative;background:var(--surface);touch-action:pan-y;z-index:1}.u-del{position:absolute;right:0;top:0;bottom:0;width:96px;background:#e5484d;color:#fff;display:grid;place-items:center;font:700 13px var(--text);z-index:0;opacity:0}.u-on .u-del{opacity:1}
.u-swipe>div+div{border-top:1px solid var(--line)}.u-swipe .row{border-bottom:0}.u-gone{transition:max-height .28s cubic-bezier(.23,1,.32,1),opacity .2s ease,padding .28s ease;max-height:0!important;opacity:0;padding-top:0!important;padding-bottom:0!important}
.u-empty{display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;padding:40px 20px}.u-empty .ring{width:72px;height:72px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,var(--primary) 12%,var(--surface));color:var(--primary)}.u-empty p{color:var(--muted);max-width:240px}.u-empty .btn{width:auto;padding:0 22px;height:46px;margin-top:6px}
.u-noresult{color:var(--muted);text-align:center;padding:24px 10px;font-size:14.5px}
.u-hide{display:none!important}
.u-splash{position:absolute;inset:0;z-index:60;background:var(--primary);color:var(--on-primary);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;transition:opacity .35s ease,transform .45s cubic-bezier(.23,1,.32,1)}
.u-splash .ic{width:92px;height:92px;border-radius:24px;background:#fff;color:var(--primary);display:grid;place-items:center;font:800 44px/1 var(--display);box-shadow:0 16px 40px -10px rgb(0 0 0 / .35);animation:sp-in .7s cubic-bezier(.34,1.56,.64,1) both}.u-splash .ic img{max-width:70%;max-height:60%;object-fit:contain}
.u-splash b{font:800 26px/1.1 var(--display);letter-spacing:-.02em;animation:sp-up .6s cubic-bezier(.23,1,.32,1) .15s both}.u-splash i{position:absolute;bottom:70px;width:28px;height:28px;border-radius:50%;border:3px solid currentColor;border-right-color:transparent;opacity:.8;animation:u-spin .8s linear infinite}
.u-splash.out{opacity:0;transform:scale(1.04)}@keyframes sp-in{from{transform:scale(.7);opacity:0}}@keyframes sp-up{from{transform:translateY(12px);opacity:0}}
.u-skel .page :is(h1,h2,h3,p,b,.stat-v,.bal-v,.price,.eta,.badge,.chip,.opt,.slot,.btn.sm,.cat-l,.meta){color:transparent!important;background:linear-gradient(90deg,var(--sk1) 0%,var(--sk2) 50%,var(--sk1) 100%) 0 0/200% 100%!important;border-color:transparent!important;border-radius:7px;animation:u-sk 1.1s linear infinite;width:fit-content;max-width:100%}
.u-skel .page :is(.pic,.avatar,.cat-ic,.dot,.bal-ic){background:var(--sk1)!important}.u-skel .page :is(.pic,.avatar,.cat-ic,.dot,.bal-ic,.chart,.prog,.map) > *{opacity:0}.u-skel .page :is(.balance,.banner,.stat.lead){background:var(--sk2)!important;box-shadow:none}
.u-skel{--sk1:color-mix(in srgb,var(--ink) 9%,var(--surface));--sk2:color-mix(in srgb,var(--ink) 4%,var(--surface))}@keyframes u-sk{to{background-position:-200% 0}}
.u-reveal .page{animation:u-rev .35s cubic-bezier(.23,1,.32,1)}@keyframes u-rev{from{opacity:.4}}
.u-splash.sp-logo{background:var(--bg);color:var(--ink)}.u-splash.sp-logo .ic{background:var(--surface);box-shadow:0 18px 50px -18px color-mix(in srgb,var(--ink) 40%,transparent);animation:sp-fade 1s cubic-bezier(.23,1,.32,1) both}.u-splash.sp-logo b{font-weight:600;letter-spacing:.02em;animation:sp-fade 1s cubic-bezier(.23,1,.32,1) .25s both}.u-splash.sp-logo i{display:none}
.u-splash.sp-quiet{background:var(--bg);color:var(--ink)}.u-splash.sp-quiet .ic{width:72px;height:72px;border-radius:18px;background:var(--primary);color:var(--on-primary);box-shadow:none;animation:none}.u-splash.sp-quiet b{display:none}.u-splash.sp-quiet i{color:var(--primary);width:22px;height:22px}
@keyframes sp-fade{from{opacity:0;transform:scale(.94)}}
.u-toast.u-bottom{top:auto;bottom:118px;transform:translate(-50%,12px) scale(.96)}.u-toast.u-bottom.on{transform:translate(-50%,0) scale(1)}
.u-done .bits{position:absolute;inset:0;pointer-events:none}.u-done .bits i{position:absolute;left:50%;top:44%;width:9px;height:9px;border-radius:2px;background:var(--c);opacity:0}
.u-done.on .bits i{animation:u-bit .9s cubic-bezier(.2,.8,.3,1) forwards}@keyframes u-bit{0%{opacity:1;transform:translate(-50%,-50%) rotate(0)}100%{opacity:0;transform:translate(calc(-50% + var(--x)),calc(-50% + var(--y))) rotate(var(--r))}}
.u-ptr{position:absolute;left:50%;top:58px;z-index:30;width:34px;height:34px;margin-left:-17px;border-radius:50%;background:var(--surface);box-shadow:0 6px 18px -6px color-mix(in srgb,var(--ink) 35%,transparent);display:grid;place-items:center;opacity:0;transform:translateY(-30px) scale(.7);pointer-events:none}
.u-ptr::after{content:"";width:16px;height:16px;border-radius:50%;border:2.5px solid var(--primary);border-right-color:transparent;transform:rotate(var(--a,0deg))}.u-ptr.spin::after{animation:u-spin .7s linear infinite}
.t-push .page{animation:t-push .32s cubic-bezier(.23,1,.32,1)}@keyframes t-push{from{transform:translateX(28px);opacity:.3}}
.t-fade .page{animation:t-fade .4s ease}@keyframes t-fade{from{opacity:0}}
.t-rise .page{animation:t-rise .45s cubic-bezier(.34,1.4,.64,1)}@keyframes t-rise{from{transform:translateY(16px);opacity:0}}
.bub.u-new{animation:u-in .3s cubic-bezier(.23,1,.32,1)}@keyframes u-in{from{opacity:0;transform:translateY(8px) scale(.96)}}
@media (prefers-reduced-motion:reduce){*{transition-duration:0s!important;animation:none!important}}` + "`" + String.raw`;document.head.appendChild(st);
/* --- loading: a splash when the app opens, a short skeleton the first time a screen opens --- */
const first=!S.seen.length,fresh=!S.seen.includes(C.screen);if(fresh){S.seen=[...S.seen,C.screen].slice(-40);save()}
const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
/* the app's UX, chosen by LOOP's UX library and written on <body data-*> (older designs have none: defaults) */
const U=document.body.dataset;
if(first){const sp=document.createElement("div");sp.className="u-splash"+(U.splash==="logo"?" sp-logo":U.splash==="quiet"?" sp-quiet":"");sp.setAttribute("aria-hidden","true");const logo=document.querySelector(".wel-logo");const ic=document.createElement("span");ic.className="ic";if(logo){const im=document.createElement("img");im.src=logo.getAttribute("src")||"";im.alt="";ic.appendChild(im)}else ic.textContent=(C.app||"A").trim().charAt(0).toUpperCase();
const nm=document.createElement("b");nm.textContent=C.app||"";sp.append(ic,nm,document.createElement("i"));document.body.appendChild(sp);setTimeout(()=>{sp.classList.add("out");setTimeout(()=>sp.remove(),400)},still?400:U.splash==="quiet"?700:U.splash==="logo"?1500:1300)}
else if(fresh&&!still&&U.skel!=="0"&&document.querySelector(".page")){document.body.classList.add("u-skel");setTimeout(()=>{document.body.classList.remove("u-skel");document.body.classList.add("u-reveal")},520)}
else if(!first&&!still&&U.trans)document.body.classList.add("t-"+U.trans.replace(/[^a-z]/g,""));
const toast=(t)=>{let el=document.querySelector(".u-toast");if(!el){el=document.createElement("div");el.className="u-toast"+(U.toast==="bottom"?" u-bottom":"");el.setAttribute("role","status");document.body.appendChild(el)}el.textContent=t;el.classList.add("on");clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove("on"),1600)};
const badges=()=>document.querySelectorAll("[data-ui=cart]").forEach(h=>{const host=h.querySelector(".pill")||h;let b=host.querySelector(".u-badge");if(!b){b=document.createElement("span");b.className="u-badge";host.style.position="relative";host.appendChild(b)}b.textContent=S.cart;b.classList.toggle("on",S.cart>0)});
const likes=()=>document.querySelectorAll("[data-ui=like]").forEach(h=>h.classList.toggle("liked",S.likes.includes(h.dataset.key||"")));
badges();likes();
const num=(t)=>{const m=(t||"").replace(/\s/g,"").match(/\d[\d.,]*/);if(!m)return NaN;let x=m[0].replace(/[.,]$/,"");if(/,\d{3}(\D|$)/.test(x)&&!/\.\d{1,2}$/.test(x.replace(/,/g,"")))x=x.replace(/,/g,"");else if(x.includes(",")&&x.includes("."))x=x.replace(/,/g,"");else x=x.replace(",",".");return parseFloat(x)};
const money=(tpl,v)=>{const r=Math.round(v*100)/100;const txt=r%1?r.toFixed(2):r>=10000?r.toLocaleString("en-US"):String(r);return /\d/.test(tpl||"")?(tpl||"").replace(/\d[\d.,]*/,txt):txt};
S.items=Array.isArray(S.items)?S.items:[];
const pick=(el,sel,cls)=>{const g=el.parentElement;g.querySelectorAll(sel).forEach(x=>{x.classList.remove(cls);x.removeAttribute("aria-pressed")});el.classList.add(cls);el.setAttribute("aria-pressed","true")};
const total=()=>{const q=document.querySelector(".qty");const n=q?+q.dataset.n:1;let extra=0;document.querySelectorAll(".addon.on").forEach(a=>{const v=num(a.dataset.price);if(v>0)extra+=v});const base=num(q?q.dataset.price:"");const note=document.querySelector(".ctabar .note");if(note&&base>0){if(!note.dataset.tpl)note.dataset.tpl=note.textContent||q.dataset.price;note.textContent=money(note.dataset.tpl,Math.round((base+extra)*n*100)/100)}};
const sheet=()=>{const chips=[...document.querySelectorAll(".chips .chip")].map(c=>c.textContent);const opts=chips.length?chips:["Popular","Newest","Price: low to high","Price: high to low"];
const wrap=document.createElement("div");wrap.innerHTML='<div class="u-scrim"></div><div class="u-sheet" role="dialog" aria-label="Filters"><span class="grab"></span><h2>Filters</h2><div class="opt-row">'+opts.map((o,i)=>'<span class="opt'+(i===0?" on":"")+'">'+o.replace(/[<&]/g,"")+'</span>').join("")+'</div><a class="btn" href="#" data-ui="close">Show results</a></div>';
document.body.appendChild(wrap);requestAnimationFrame(()=>requestAnimationFrame(()=>wrap.classList.add("u-open")));
const close=()=>{wrap.classList.remove("u-open");setTimeout(()=>wrap.remove(),320)};wrap.querySelector(".u-scrim").addEventListener("click",close);wrap._close=close};
const send=()=>{const i=document.querySelector(".composer input");const c=document.querySelector(".chat");if(!i||!c||!i.value.trim())return;const p=document.createElement("p");p.className="bub me u-new";p.textContent=i.value.trim();c.appendChild(p);i.value="";c.scrollTop=c.scrollHeight;
setTimeout(()=>{const r=document.createElement("p");r.className="bub them u-new";r.textContent="…";c.appendChild(r);setTimeout(()=>{const prev=[...c.querySelectorAll(".bub.them")].slice(0,-1).pop();r.textContent=prev?prev.textContent:"OK";c.scrollTop=c.scrollHeight},700)},400)};
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.closest&&e.target.closest(".composer")){e.preventDefault();send()}});
document.addEventListener("click",e=>{const t=e.target instanceof Element?e.target:null;if(!t)return;
if(t.closest("input,textarea")){e.stopImmediatePropagation();return}
const stop=()=>{e.preventDefault();e.stopImmediatePropagation()};
let el;
if((el=t.closest("[data-ui=close]"))){stop();const w=el.closest(".u-open");if(w&&w.parentElement._close)w.parentElement._close();else if(w){w.parentElement.classList.remove("u-open")}document.querySelectorAll(".u-open").forEach(x=>{x.classList.remove("u-open");setTimeout(()=>x.remove(),320)});toast("Filters applied");return}
if(t.closest(".u-sheet")){if((el=t.closest(".opt"))){stop();pick(el,".opt","on")}return}
if((el=t.closest(".chips .chip"))){stop();pick(el,".chip","on");return}
if((el=t.closest(".seg span"))){stop();pick(el,"span","on");return}
if((el=t.closest(".opt-row .opt"))){stop();pick(el,".opt","on");return}
if((el=t.closest(".days .day"))){stop();pick(el,".day","on");return}
if((el=t.closest(".slots .slot"))){stop();pick(el,".slot","on");return}
if((el=t.closest(".cats .cat"))){stop();pick(el,".cat","on");return}
if((el=t.closest(".sw"))){stop();const on=!el.classList.contains("on");el.classList.toggle("on",on);el.setAttribute("aria-checked",String(on));return}
if((el=t.closest(".addon"))){stop();const on=!el.classList.contains("on");el.classList.toggle("on",on);el.setAttribute("aria-checked",String(on));total();return}
if((el=t.closest(".qty button"))){stop();const q=el.closest(".qty");let n=+q.dataset.n+(el.dataset.d==="+"?1:-1);n=Math.max(1,Math.min(20,n));q.dataset.n=n;q.querySelector("b").textContent=n;total();return}
if((el=t.closest("[data-ui=like]"))){stop();const k=el.dataset.key||"";S.likes=S.likes.includes(k)?S.likes.filter(x=>x!==k):[...S.likes,k];likes();el.classList.remove("u-pop");void el.offsetWidth;el.classList.add("u-pop");toast(S.likes.includes(k)?"Saved to favourites":"Removed from favourites");save();return}
if((el=t.closest(".search-f,[data-ui=filter]"))){stop();sheet();return}
if((el=t.closest("[data-ui=send]"))){stop();send();return}
if((el=t.closest(".pplay"))){stop();el.classList.toggle("paused");const bar=document.querySelector(".pbar span");if(bar){const w=parseFloat(bar.style.width)||0;bar.style.transition="width 8s linear";bar.style.width=el.classList.contains("paused")?w+"%":"100%"}return}
if((el=t.closest("[data-ui=cta]"))&&/add|ajout|zid|basket|panier|cart|bag|sla|ajouter|añadir|hinzu/i.test(el.textContent||"")){const q=document.querySelector(".qty");const n=q?+q.dataset.n:1;const base=num(q?q.dataset.price:(document.querySelector(".info .price")||{}).textContent);let extra=0;const xs=[];document.querySelectorAll(".addon.on").forEach(a=>{const v=num(a.dataset.price);if(v>0)extra+=v;xs.push(a.querySelector("h3").textContent)});document.querySelectorAll(".opt-row .opt.on").forEach(o=>xs.unshift(o.textContent));
const title=((document.querySelector(".info h1")||{}).textContent||document.title||"").trim();const pic=document.querySelector(".hero .pic");
if(title&&base>0){const same=S.items.find(it=>it.t===title&&it.x===xs.join(", "));if(same)same.q+=n;else S.items.push({t:title,p:base+extra,q:n,x:xs.join(", "),tpl:q?q.dataset.price:String(base),img:pic?pic.getAttribute("style")||"":""});S.items=S.items.slice(-12)}
S.cart+=n;save();badges();document.querySelectorAll("[data-ui=cart] .u-badge").forEach(b=>{b.classList.remove("u-pop");void b.offsetWidth;b.classList.add("u-pop")});toast("Added to basket");const to=el.getAttribute("data-goto");if(to){stop();setTimeout(()=>parent.postMessage({uni:"goto",to},"*"),650)}return}
if((el=t.closest("[data-ui=cta]"))&&!el.classList.contains("u-ok")&&/pay|book|send|confirm|order|checkout|pla(ce|tz)|réserv|reserv|payer|envoyer|commander|khlles|sift|7jz|buchen|zahlen|pagar|enviar/i.test(el.textContent||"")){stop();if(!check())return;finish(el);return}
if((el=t.closest(".tabs a[aria-current=page]"))){stop();const pg=document.querySelector(".page");if(pg)pg.scrollTo({top:0,behavior:"smooth"});return}
if((el=t.closest(".u-empty [data-ui=browse]"))){stop();const h=document.querySelector(".tabs a");if(h&&h.dataset.goto)parent.postMessage({uni:"goto",to:h.dataset.goto},"*");else parent.postMessage({uni:"goto",to:"back"},"*");return}
if((el=t.closest(".bal-act,.sec-go,.iconbtn:not([data-goto])"))&&!el.closest("[data-goto]")){stop();toast((el.textContent||"").trim()||"Coming up");return}
},true);
/* --- live search: typing filters the rows, tiles and cards of this screen --- */
document.addEventListener("input",e=>{const i=e.target;if(!(i instanceof HTMLInputElement)||!i.closest(".search"))return;const q=i.value.trim().toLowerCase();let shown=0;
document.querySelectorAll(".page .list .row,.page .tile,.page .ccard").forEach(r=>{const hit=!q||(r.textContent||"").toLowerCase().includes(q);r.classList.toggle("u-hide",!hit);if(hit)shown++});
document.querySelectorAll(".page .sec").forEach(sec=>{const items=sec.querySelectorAll(".row,.tile,.ccard");if(items.length)sec.classList.toggle("u-hide",[...items].every(x=>x.classList.contains("u-hide")))});
let nr=document.querySelector(".u-noresult");if(q&&!shown){if(!nr){nr=document.createElement("p");nr.className="u-noresult";const sb=i.closest(".search"),nx=sb.nextElementSibling;(nx&&nx.matches(".chips,.seg,.cats")?nx:sb).after(nr)}nr.textContent="No results for “"+i.value.trim()+"”. Try another word."}else if(nr)nr.remove()});
/* --- forms: required fields, then a short wait, then the success moment --- */
const check=()=>{let ok=true;document.querySelectorAll(".page .field").forEach(f=>{const i=f.querySelector("input");const bad=i&&!i.value.trim();f.classList.toggle("err",!!bad);let m=f.querySelector(".u-err");if(bad){ok&&i.focus();ok=false;if(!m){m=document.createElement("span");m.className="u-err";f.appendChild(m)}m.textContent="Please fill this in"}else if(m)m.remove()});return ok};
document.addEventListener("input",e=>{const f=e.target.closest&&e.target.closest(".field.err");if(f&&e.target.value.trim()){f.classList.remove("err");const m=f.querySelector(".u-err");if(m)m.remove()}});
const finish=(btn)=>{btn.classList.add("u-busy");const label=btn.textContent;setTimeout(()=>{btn.classList.remove("u-busy");const d=document.createElement("div");d.className="u-done";d.setAttribute("role","status");
const paid=/pay|payer|order|commander|checkout|pagar|zahlen|khlles/i.test(label);d.innerHTML='<span class="ring"><svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span><h2></h2><p></p>';
if(U.success==="burst"){const bits=document.createElement("span");bits.className="bits";for(let k=0;k<18;k++){const b=document.createElement("i");const a=k/18*Math.PI*2,r=90+(k%3)*40;b.style.cssText="--x:"+Math.round(Math.cos(a)*r)+"px;--y:"+Math.round(Math.sin(a)*r)+"px;--r:"+(k*47%360)+"deg;--c:"+(k%3===0?"var(--accent)":k%3===1?"var(--primary)":"color-mix(in srgb,var(--primary) 45%,#fff)")+";animation-delay:"+(.15+k%4*.03)+"s";bits.appendChild(b)}d.appendChild(bits)}
d.querySelector("h2").textContent=paid?"Order confirmed":/book|réserv|reserv|7jz|buchen/i.test(label)?"You're booked":/send|envoyer|sift|enviar/i.test(label)?"Sent":"Done";d.querySelector("p").textContent=label.trim();
document.body.appendChild(d);requestAnimationFrame(()=>requestAnimationFrame(()=>d.classList.add("on")));if(paid){S.cart=0;S.items=[];save()}
const to=btn.getAttribute("data-goto");setTimeout(()=>{if(to)parent.postMessage({uni:"goto",to},"*");else{d.classList.remove("on");setTimeout(()=>d.remove(),260)}},1500)},800)};
/* --- the basket screen shows what was really added --- */
const basket=()=>{const sum=document.querySelector(".page .sum");if(!sum||!S.items.length&&!document.querySelector(".u-swipe"))return;const list=[...document.querySelectorAll(".page .list")].find(l=>l.compareDocumentPosition(sum)&Node.DOCUMENT_POSITION_FOLLOWING);if(!list)return;
const tpl=S.items[0]?S.items[0].tpl:"";list.classList.add("u-swipe");if(!list.dataset.done){list.dataset.done="1";const one=list.querySelector(".row");const thumb=one&&one.querySelector(".thumb");list.innerHTML=S.items.map((it,k)=>'<div class="row" data-k="'+k+'">'+(thumb?'<span class="pic thumb" style="'+(it.img||thumb.getAttribute("style")||"").replace(/"/g,"&quot;")+'"></span>':"")+'<span class="grow"><h3></h3><p class="muted"></p></span><span class="row-r"><b></b><span class="muted small"></span></span></div>').join("");
list.querySelectorAll(".row").forEach((r,k)=>{const it=S.items[k];r.querySelector("h3").textContent=it.t;r.querySelector("p").textContent=it.x;r.querySelector("b").textContent=money(it.tpl,it.p*it.q);r.querySelector(".small").textContent="× "+it.q;const del=document.createElement("span");del.className="u-del";del.textContent="Remove";r.before(del);const w=document.createElement("div");w.style.position="relative";r.parentNode.insertBefore(w,del);w.appendChild(del);w.appendChild(r)})}
const sub=S.items.reduce((a,it)=>a+it.p*it.q,0);const lines=sum.querySelectorAll(".sum-l");let other=0;lines.forEach((l,k)=>{const v=l.children[1];if(k===0){v.textContent=money(tpl||v.textContent,sub)}else{const n=num(v.textContent);if(n>0&&!/-|−/.test(v.textContent))other+=n}});
const tot=sum.querySelector(".sum-t b");const total=sub+other;if(tot)tot.textContent=money(tpl||tot.textContent,total);const cta=document.querySelector(".ctabar .btn");if(cta&&/\d/.test(cta.textContent))cta.textContent=money(cta.textContent,total);
if(!S.items.length){const page=document.querySelector(".page");const top=page.querySelector(".bar");page.innerHTML='<div class="u-empty"><span class="ring"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1 13H6z"/><path d="M9 8a3 3 0 0 1 6 0"/></svg></span><h2>Your basket is empty</h2><p>Add something you like and it will wait for you here.</p><a class="btn" href="#" data-ui="browse">Browse</a></div>';if(top)page.prepend(top);const bar=document.querySelector(".ctabar");if(bar)bar.remove()}};
basket();
/* --- swipe a basket row left to remove it --- */
let sw=null;document.addEventListener("pointerdown",e=>{const r=e.target.closest&&e.target.closest(".u-swipe .row");if(r)sw={r,x:e.clientX,y:e.clientY,dx:0,on:false}},true);
document.addEventListener("pointermove",e=>{if(!sw)return;const dx=e.clientX-sw.x,dy=e.clientY-sw.y;if(!sw.on){if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy))sw.on=true;else if(Math.abs(dy)>8){sw=null;return}else return}sw.dx=Math.min(0,dx);sw.r.parentNode.classList.add("u-on");const d=sw.dx<-96?-96+(sw.dx+96)*.3:sw.dx;sw.r.style.transition="none";sw.r.style.transform="translateX("+d+"px)"},true);
document.addEventListener("pointerup",e=>{if(!sw)return;const {r,dx,on}=sw;sw=null;r.style.transition="transform .3s cubic-bezier(.23,1,.32,1)";if(!on){r.style.transform="";return}e.preventDefault();
if(dx<-120){r.style.transform="translateX(-100%)";const w=r.parentNode;w.style.maxHeight=w.offsetHeight+"px";requestAnimationFrame(()=>w.classList.add("u-gone"));const k=+r.dataset.k;const it=S.items[k];if(it){S.cart=Math.max(0,S.cart-it.q);S.items.splice(k,1);save();badges()}
setTimeout(()=>{w.remove();document.querySelectorAll(".u-swipe .row").forEach((x,n)=>x.dataset.k=n);basket()},300);toast("Removed")}else{const keep=dx<-60;r.style.transform=keep?"translateX(-96px)":"";if(!keep)setTimeout(()=>r.parentNode&&r.parentNode.classList.remove("u-on"),300)}},true);
document.addEventListener("click",e=>{const d=e.target.closest&&e.target.closest(".u-del");if(d){e.preventDefault();e.stopImmediatePropagation();const r=d.parentNode.querySelector(".row");sw={r,x:0,y:0,dx:-200,on:true};document.dispatchEvent(new PointerEvent("pointerup"))}},true);
/* --- swipe from the left edge to go back; drag a sheet down to close it --- */
let edge=null;document.addEventListener("pointerdown",e=>{if(e.clientX<22&&!document.querySelector(".u-open"))edge={x:e.clientX,y:e.clientY};const g=e.target.closest&&e.target.closest(".u-sheet");if(g)edge={sheet:g,y:e.clientY,x:e.clientX,t:Date.now()}},true);
document.addEventListener("pointermove",e=>{if(edge&&edge.sheet){const dy=Math.max(0,e.clientY-edge.y);if(dy>4){edge.sheet.style.transition="none";edge.sheet.style.transform="translateY("+dy+"px)"}}},true);
document.addEventListener("pointerup",e=>{if(!edge)return;const ed=edge;edge=null;if(ed.sheet){const dy=e.clientY-ed.y,v=dy/Math.max(1,Date.now()-ed.t);ed.sheet.style.transition="";ed.sheet.style.transform="";if(dy>110||v>.6&&dy>30){const w=ed.sheet.parentNode;if(w._close)w._close()}return}
if(e.clientX-ed.x>90&&Math.abs(e.clientY-ed.y)<80)parent.postMessage({uni:"goto",to:"back"},"*")},true);
/* --- a hairline under the app bar once the page scrolls --- */
/* --- pull down to refresh lists that change (when LOOP's UX library chose it for this app) --- */
const pgp=document.querySelector(".page");if(U.pull==="1"&&pgp&&pgp.querySelector(".row,.ccard,.tile,.feed,.tx")){let pull=null;const ind=document.createElement("div");ind.className="u-ptr";ind.setAttribute("aria-hidden","true");document.body.appendChild(ind);
pgp.addEventListener("pointerdown",e=>{if(pgp.scrollTop<=0&&!e.target.closest(".u-swipe,.carousel,.chips,.cats"))pull={y:e.clientY}});
document.addEventListener("pointermove",e=>{if(!pull)return;const dy=Math.max(0,e.clientY-pull.y);if(dy<6)return;const d=Math.min(dy,120);pull.d=d;ind.style.transition="none";ind.style.opacity=String(Math.min(1,d/60));ind.style.transform="translateY("+(d*.5-30)+"px) scale("+(.7+Math.min(.3,d/300))+")";ind.style.setProperty("--a",d*3+"deg");pgp.style.transform="translateY("+d*.35+"px)"});
document.addEventListener("pointerup",()=>{if(!pull)return;const ok=(pull.d||0)>=70;pull=null;pgp.style.transition="transform .4s cubic-bezier(.23,1,.32,1)";ind.style.transition="opacity .25s ease,transform .35s cubic-bezier(.23,1,.32,1)";
if(ok){ind.classList.add("spin");ind.style.transform="translateY(10px) scale(1)";pgp.style.transform="translateY(44px)";setTimeout(()=>{ind.classList.remove("spin");ind.style.opacity="0";ind.style.transform="";pgp.style.transform="";toast("Up to date")},900)}else{ind.style.opacity="0";ind.style.transform="";pgp.style.transform=""}})}
const pg=document.querySelector(".page");if(pg)pg.addEventListener("scroll",()=>document.body.classList.toggle("u-scrolled",pg.scrollTop>4),{passive:true});
})()</script>`;
}
