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
