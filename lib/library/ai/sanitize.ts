/**
 * Makes third-party component markup safe and self-contained for a Studio screen (a sandboxed iframe with scripts
 * disabled, no external images). Pure string work: nothing from the component is ever executed.
 */

export type Sanitized = { html: string; flags: string[] };

const IMG_ATTRS = /\s(?:src|srcset|sizes|loading|decoding|fetchpriority|width|height)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi;

export function sanitizeHtml(input: string): Sanitized {
  const flags = new Set<string>();
  let html = input;
  if (/<script\b/i.test(html)) flags.add("script-removed");
  html = html.replace(/<script\b[\s\S]*?<\/script\s*>/gi, "").replace(/<script\b[^>]*>/gi, "");
  if (/<style\b/i.test(html)) flags.add("inline-style-block");
  html = html.replace(/<style\b[\s\S]*?<\/style\s*>/gi, "");
  if (/<(iframe|object|embed|video|audio|source|track|canvas)\b/i.test(html)) flags.add("embedded-media-removed");
  html = html.replace(/<(iframe|object|embed|video|audio|canvas)\b[\s\S]*?<\/\1\s*>/gi, "").replace(/<(iframe|object|embed|source|track|link|meta|base)\b[^>]*>/gi, "");
  // Event handlers, framework bindings (Alpine x-*, Vue @/:), and javascript: URLs.
  if (/\son[a-z]+\s*=/i.test(html)) flags.add("event-handlers-removed");
  html = html.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  html = html.replace(/\s(?:x-[a-z:.-]+|@[a-z:.-]+|:[a-z][a-z-]*)\s*=\s*("[^"]*"|'[^']*')/gi, "");
  html = html.replace(/\s(href|xlink:href|action|formaction)\s*=\s*("|')\s*(?:javascript|data|vbscript):[^"']*\2/gi, ' $1="#"');
  html = html.replace(/\sstyle\s*=\s*("|')[^"']*url\([^)]*\)[^"']*\1/gi, "");
  // Pictures become drawn placeholders that keep the element's classes (size, ratio, radius).
  if (/<img\b/i.test(html)) flags.add("images-replaced");
  html = html.replace(/<img\b([^>]*?)\/?>/gi, (_m, attrs: string) => {
    const alt = attrs.match(/\salt\s*=\s*("([^"]*)"|'([^']*)')/i);
    const label = (alt?.[2] ?? alt?.[3] ?? "").trim();
    const rest = attrs.replace(IMG_ATTRS, "").replace(/\salt\s*=\s*("[^"]*"|'[^']*')/i, "");
    return `<span data-k-img${label ? ` role="img" aria-label="${label.replace(/"/g, "&quot;")}"` : ' aria-hidden="true"'}${rest}></span>`;
  });
  html = html.replace(/<picture\b[^>]*>|<\/picture>/gi, "");
  return { html: html.replace(/\n{3,}/g, "\n\n").trim(), flags: [...flags] };
}

/** The style placeholders need (pictures drawn with the app's own colours). */
export const IMG_PLACEHOLDER_CSS =
  "[data-k-img]{display:block;min-height:3rem;background:linear-gradient(135deg,color-mix(in oklab,var(--primary,#94a3b8) 38%,var(--surface,#fff)),color-mix(in oklab,var(--accent,#cbd5e1) 30%,var(--surface,#fff)))}";

/** Plain CSS that would leak out of the component or load files. */
export function cssProblems(css: string) {
  const flags: string[] = [];
  if (/@import|url\(\s*['"]?(?:https?:)?\/\//i.test(css)) flags.push("external-assets");
  if (/(^|[\s,}])(html|body|:root|\*)\s*[,{]/.test(css)) flags.push("global-selectors");
  if (/(^|})\s*(button|input|a|p|div|span|label|form|ul|li|h[1-6]|svg|select|textarea|section|img)([:\s,{>+~[]|::)/m.test(css)) flags.push("element-selectors");
  if (/(^|[\s,}])#[a-z][\w-]*\s*[{,:.]/i.test(css)) flags.push("id-selectors");
  return flags;
}
