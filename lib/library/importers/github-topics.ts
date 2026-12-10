import "server-only";
import { add, fetchJson, log, rpc, sha1, upsertResources, zero, type Importer, type ResourceRow } from "../core";

/**
 * Open-source projects found through GitHub topics: website and landing page templates, dashboards, mobile app
 * templates, UI kits, design systems, illustrations, CSS animations, backgrounds and JavaScript libraries.
 * Metadata and links only (the code stays in each repository). Only repositories with an open-source license
 * GitHub recognises are kept, and each keeps that license.
 *
 * The search API allows 10 requests a minute without a token (30 with GITHUB_TOKEN), so queries are paced.
 */
type Q = { q: string; category: string; sub: string; type: string; tags: string[] };

const QUERIES: Q[] = [
  { q: "topic:website-template stars:>=30", category: "website-design", sub: "website-templates", type: "template", tags: ["website template"] },
  { q: "topic:html-template stars:>=30", category: "website-design", sub: "website-templates", type: "template", tags: ["html template"] },
  { q: "topic:tailwind-template stars:>=20", category: "website-design", sub: "website-templates", type: "template", tags: ["tailwind", "template"] },
  { q: "topic:landing-page-template stars:>=20", category: "website-design", sub: "landing-pages", type: "template", tags: ["landing page"] },
  { q: "topic:landing-page stars:>=150", category: "website-design", sub: "landing-pages", type: "template", tags: ["landing page"] },
  { q: "topic:admin-dashboard stars:>=100", category: "website-design", sub: "dashboards", type: "template", tags: ["dashboard", "admin"] },
  { q: "topic:admin-template stars:>=50", category: "website-design", sub: "admin-panels", type: "template", tags: ["admin template"] },
  { q: "topic:dashboard-template stars:>=30", category: "website-design", sub: "dashboards", type: "template", tags: ["dashboard template"] },
  { q: "topic:saas-boilerplate stars:>=50", category: "website-design", sub: "saas", type: "template", tags: ["saas", "boilerplate"] },
  { q: "topic:portfolio-template stars:>=30", category: "website-design", sub: "portfolio", type: "template", tags: ["portfolio"] },
  { q: "topic:ecommerce-template stars:>=20", category: "website-design", sub: "e-commerce", type: "template", tags: ["e-commerce"] },
  { q: "topic:blog-template stars:>=50", category: "website-design", sub: "blogs", type: "template", tags: ["blog"] },
  { q: "topic:react-native-template stars:>=30", category: "mobile-design", sub: "mobile-app-templates", type: "template", tags: ["react native", "template"] },
  { q: "topic:flutter-ui stars:>=50", category: "mobile-design", sub: "mobile-ui-kits", type: "template", tags: ["flutter", "mobile ui"] },
  { q: "topic:mobile-ui stars:>=30", category: "mobile-design", sub: "mobile-ui-kits", type: "template", tags: ["mobile ui"] },
  { q: "topic:ui-kit stars:>=100", category: "design-assets", sub: "ui-kits", type: "registry", tags: ["ui kit"] },
  { q: "topic:design-system stars:>=300", category: "ux-design", sub: "design-systems", type: "registry", tags: ["design system"] },
  { q: "topic:illustrations stars:>=50", category: "design-assets", sub: "illustrations", type: "resource", tags: ["illustrations"] },
  { q: "topic:css-animations stars:>=100", category: "development", sub: "css-animations", type: "resource", tags: ["css animation"] },
  { q: "topic:css-patterns stars:>=20", category: "ui-components", sub: "patterns", type: "resource", tags: ["css patterns", "backgrounds"] },
  { q: "topic:animation-library stars:>=500", category: "development", sub: "animation-libraries", type: "resource", tags: ["animation library"] },
  { q: "topic:javascript-library stars:>=1500", category: "development", sub: "javascript-libraries", type: "resource", tags: ["javascript library"] },
  { q: "topic:react-components stars:>=800", category: "development", sub: "react", type: "registry", tags: ["react components"] },
  { q: "topic:vue-components stars:>=300", category: "development", sub: "vue", type: "registry", tags: ["vue components"] },
];

const OPEN = new Set(["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "MPL-2.0", "CC0-1.0", "Unlicense", "0BSD", "CC-BY-4.0", "OFL-1.1", "Zlib", "LGPL-3.0", "GPL-3.0", "GPL-2.0", "AGPL-3.0", "EPL-2.0", "CC-BY-SA-4.0"]);

type Repo = {
  full_name: string; name: string; html_url: string; description: string | null; homepage: string | null; stargazers_count: number;
  topics?: string[]; language: string | null; license: { spdx_id: string; name: string } | null; owner: { login: string; html_url: string };
  archived: boolean; fork: boolean; pushed_at: string;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const FRAMEWORK: [RegExp, string][] = [[/react-native|expo/, "react-native"], [/\bnext(js)?\b|nextjs/, "react"], [/\breact\b/, "react"], [/\bvue|nuxt/, "vue"], [/svelte/, "svelte"], [/angular/, "angular"], [/flutter|dart/, "flutter"], [/tailwind/, "tailwind"]];

function frameworkOf(r: Repo) {
  const text = `${(r.topics ?? []).join(" ")} ${r.language ?? ""}`.toLowerCase();
  return FRAMEWORK.find(([re]) => re.test(text))?.[1] ?? (r.language === "HTML" || r.language === "CSS" ? "html-css" : null);
}

export const githubTopics: Importer = {
  source: {
    id: "github-topics", name: "GitHub open-source projects", kind: "api", url: "https://github.com/topics",
    attribution: "Project metadata from the GitHub API. Each project keeps its own license and authors.",
    config: { queries: QUERIES.length },
  },
  async run({ force }) {
    const counts = zero();
    const pace = process.env.GITHUB_TOKEN ? 2_200 : 6_500;
    const byRepo = new Map<string, { repo: Repo; q: Q }>();
    const notes: string[] = [];
    for (const [i, q] of QUERIES.entries()) {
      if (i) await sleep(pace);
      try {
        const res = await fetchJson<{ items: Repo[] }>(`https://api.github.com/search/repositories?q=${encodeURIComponent(q.q)}&sort=stars&order=desc&per_page=100`);
        for (const r of res.items) if (!byRepo.has(r.full_name)) byRepo.set(r.full_name, { repo: r, q });
      } catch (e) {
        counts.failed++;
        notes.push(`${q.q}: ${e instanceof Error ? e.message : e}`);
      }
    }
    const known = await rpc<Record<string, string>>("library_source_hashes", { p_source: "github-topics" });
    const rows: ResourceRow[] = [];
    let skipped = 0;
    for (const { repo: r, q } of byRepo.values()) {
      const spdx = r.license?.spdx_id;
      if (!spdx || !OPEN.has(spdx) || r.archived || r.fork) { skipped++; continue; }
      const hash = sha1(JSON.stringify([r.description, r.homepage, r.stargazers_count, r.topics, spdx, q.sub]));
      if (!force && known[r.full_name] === hash) { counts.unchanged++; continue; }
      const homepage = r.homepage && /^https?:\/\//.test(r.homepage) ? r.homepage : null;
      rows.push({
        external_id: r.full_name,
        slug: `gh-${r.full_name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`.slice(0, 120),
        title: r.name.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
        description: r.description?.slice(0, 500) ?? null,
        category: q.category,
        subcategory: q.sub,
        tags: [...new Set([...q.tags, ...(r.topics ?? []).slice(0, 8)])].slice(0, 12),
        framework: frameworkOf(r),
        language: r.language?.toLowerCase() ?? null,
        resource_type: q.type,
        website_url: homepage ?? r.html_url,
        preview_url: homepage,
        github_url: r.html_url,
        author: r.owner.login,
        author_url: r.owner.html_url,
        license: spdx,
        attribution: `${r.full_name} by ${r.owner.login}. ${r.license?.name ?? spdx}.`,
        github_stars: r.stargazers_count,
        renderable: false,
        meta: { pushed_at: r.pushed_at, query: q.q },
        source_hash: hash,
      });
    }
    add(counts, await upsertResources("github-topics", rows));
    log("github-topics", `${byRepo.size} repos found, ${skipped} skipped (no open license, archived or fork)`);
    // Search results shift from day to day, so a repo missing from today's results is kept rather than marked removed.
    return { version: new Date().toISOString().slice(0, 10), counts, notes: [`${byRepo.size} found, ${skipped} skipped`, ...notes.slice(0, 3)] };
  },
};
