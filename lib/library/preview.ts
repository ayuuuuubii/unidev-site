/**
 * Builds the isolated document a component preview runs in. Previews always render in an <iframe sandbox> without
 * same-origin, and this Content-Security-Policy forbids inline scripts and network access: imported code is shown,
 * never trusted. Tailwind components get the official Tailwind CDN script, the only script allowed.
 */
/** Drops tags that could act outside the preview's styling (scripts, refreshes, base URLs, nested frames). */
export function stripActive(html: string) {
  return html
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, "")
    .replace(/<(script|meta|base|iframe|frame|object|embed|link)\b[^>]*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
}

const TW3 = "https://cdn.tailwindcss.com";
const TW4 = "https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4";

export function previewDoc({ html = "", css = "", tailwind = false, tw4 = false, full = false, dark = false, scale = 1 }: { html?: string; css?: string; tailwind?: boolean; tw4?: boolean; full?: boolean; dark?: boolean; scale?: number }) {
  const tw = tw4 ? TW4 : tailwind ? TW3 : null;
  const csp = [
    "default-src 'none'",
    "style-src 'unsafe-inline' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com data:",
    "img-src data: https:",
    tw ? `script-src ${tw}` : "script-src 'none'",
  ].join("; ");
  const bg = dark ? "#16161c" : "#f7f7f3";
  const fg = dark ? "#f2f2f2" : "#0e0e12";
  return `<!doctype html><html${dark ? ' class="dark"' : ""}><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="viewport" content="width=device-width,initial-scale=1">${tw ? `<script src="${tw}"></script>` : ""}<style>html,body{margin:0;min-height:100%;background:${bg};color:${fg};font-family:system-ui,-apple-system,"Segoe UI",sans-serif}body{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;overflow:${scale < 1 ? "hidden" : "auto"}}#u-root{zoom:${scale}${full ? ";width:100%" : ""}}${full ? "body{align-items:flex-start;padding:0}" : ""}</style><style>${css.replace(/<\/style/gi, "<\\/style")}</style></head><body><div id="u-root">${stripActive(html)}</div></body></html>`;
}
