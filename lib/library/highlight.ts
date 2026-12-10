import "server-only";

/** Server-side syntax highlighting (Shiki), so no highlighter ships to the browser. Falls back to escaped text. */
const LANG: Record<string, string> = { html: "html", css: "css", js: "javascript", jsx: "jsx", tsx: "tsx", ts: "typescript", vue: "vue", json: "json", svelte: "svelte" };
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function highlight(code: string, kind: string) {
  const lang = LANG[kind];
  if (!lang || code.length > 120_000) return `<pre class="shiki"><code>${esc(code)}</code></pre>`;
  try {
    const { codeToHtml } = await import("shiki");
    return await codeToHtml(code, { lang, theme: "github-light" });
  } catch {
    return `<pre class="shiki"><code>${esc(code)}</code></pre>`;
  }
}
