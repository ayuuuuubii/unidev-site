import "server-only";
import { siteUrl } from "@/lib/polar";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { canUseIntel, getIntel, knowledgeById, knowledgeLimited, motionSource, READ_MAX, searchKnowledge, SKILL_NAMES, skillByName } from "@/lib/intel";

/*
 * uniDev's Skills, Knowledge Base and motion library on the connector. The customer's own agent (Claude, Codex,
 * OpenCode…) does the work; uniDev supplies the method (Skills), the rules (Knowledge) and the parts (library, motion).
 * Skills are also offered as MCP prompts, so agents that support prompts show them as commands.
 */

type Content = { type: "text"; text: string };
type Result = { content: Content[]; isError?: boolean; structuredContent?: Record<string, unknown> };
const fail = (t: string): Result => ({ content: [{ type: "text", text: t }], isError: true });
const json = (v: Record<string, unknown>): Result => ({ content: [{ type: "text", text: JSON.stringify(v, null, 2) }], structuredContent: v });
const LOCKED = "uniDev Skills and the Knowledge Base come with a Pro or Max plan. See the plans: " + `${siteUrl()}/#pricing`;

const DOMAINS = ["mobile", "design-systems", "styles", "frontend-development", "references"];

export const INTEL_TOOLS = [
  {
    name: "get_skill",
    title: "Get a uniDev Skill",
    description: `Returns one of uniDev's Skills: the step-by-step method uniDev uses for a kind of work, with its inputs, steps, quality checks and hand-offs. Follow it for the customer's task. Skills: ${SKILL_NAMES.join(", ")}.`,
    inputSchema: { type: "object", properties: { name: { type: "string", enum: [...SKILL_NAMES], description: "The Skill to get." } }, required: ["name"], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "search_knowledge",
    title: "Search the uniDev Knowledge Base",
    description: "Searches uniDev's Knowledge Base (mobile UI/UX rules, screen patterns, accessibility, navigation, states, design systems, visual styles and React Native implementation notes). Returns the best records with a short excerpt; read the ones you need with read_knowledge. Search for what the task needs right now, not for everything.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "What you need, in a few words: \"empty states\", \"tab bar on Android\", \"checkout form errors\"." },
        domain: { type: "string", enum: DOMAINS, description: "Optional: limit to one area." },
        platform: { type: "string", enum: ["ios", "android", "cross"], description: "Optional: records for one platform (cross-platform records are always included)." },
      },
      required: ["query"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "read_knowledge",
    title: "Read Knowledge Base records",
    description: `Reads up to ${READ_MAX} Knowledge Base records in full (rule, why, do, avoid, check), by the ids search_knowledge returned. Apply them to the work and check the result against their "Check" lines.`,
    inputSchema: { type: "object", properties: { ids: { type: "array", items: { type: "string" }, minItems: 1, maxItems: READ_MAX } }, required: ["ids"], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "search_motion",
    title: "Find a mobile motion effect",
    description: "Lists uniDev's React Native motion effects (transitions, motion, UI and UX: card expand, glass tab bar, like burst, onboarding, swipe actions, pay button, collapsing header, snap sheet, paywall, skeleton), with a looping preview and a live demo for each. Pass a slug to get the full source code (Expo, Reanimated 4, Gesture Handler), under the MIT licence.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Optional: what the motion is for, e.g. \"delete a row\", \"bottom sheet\", \"loading\"." },
        slug: { type: "string", description: "Optional: an effect's slug, to get its source code." },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
] as const;

type MobileRow = { slug: string; title: string; summary: string; section: string; topic: string; stack: string[]; license: string; preview_video_url: string | null; live_preview_url: string | null; kind: string };

export async function callIntelTool(userId: string, name: string, args: Record<string, unknown>): Promise<Result> {
  if (name !== "search_motion") {
    if (!(await canUseIntel(userId))) return fail(LOCKED);
    if (name !== "get_skill" && knowledgeLimited(userId)) return fail("Too many Knowledge Base calls. Wait a minute, and search only for what the task needs.");
  }
  const intel = await getIntel();
  if (!intel.skills.length) return fail("uniDev's Skills and Knowledge Base are being updated. Try again in a few minutes.");
  switch (name) {
    case "get_skill": {
      const skill = skillByName(intel, String(args.name ?? ""));
      if (!skill) return fail(`Unknown Skill. Skills: ${SKILL_NAMES.join(", ")}.`);
      return { content: [{ type: "text", text: `${skill.body}\n\n---\nuniDev tools for this Skill: search_knowledge and read_knowledge for the rules it cites (ids like mob-…, ds-…, sty-…), library_kit and search_library for real components, search_motion for motion, generate_app / save_app to create an app in the studio, open_app / update_app to change one.` }], structuredContent: { name: skill.name, version: skill.version } };
    }
    case "search_knowledge": {
      const query = String(args.query ?? "").slice(0, 200);
      if (query.trim().length < 2) return fail("Say what you need in a few words.");
      const results = searchKnowledge(intel, query, { domain: typeof args.domain === "string" ? args.domain : undefined, platform: typeof args.platform === "string" ? args.platform : undefined });
      return json(results.length ? { results, next: "Read the records you need with read_knowledge." } : { results, note: "Nothing matched. Try other words." });
    }
    case "read_knowledge": {
      const ids = Array.isArray(args.ids) ? (args.ids as unknown[]).map(String).slice(0, READ_MAX) : [];
      const found = ids.map((id) => knowledgeById(intel, id)).filter((k) => k !== null);
      if (!found.length) return fail("No record with those ids. Use the ids search_knowledge returned.");
      return { content: found.map((k) => ({ type: "text" as const, text: `# ${k.title} (${k.id})\nDomain: ${k.domain} · Platform: ${k.platform} · Confidence: ${k.confidence}\n\n${k.body}` })) };
    }
    case "search_motion": {
      const { data, error } = await supabaseAdmin().rpc("library_mobile", { p_drafts: false });
      if (error) return fail("Could not load the motion library. Try again in a moment.");
      const site = siteUrl();
      const effects = ((data ?? []) as MobileRow[]).filter((r) => r.kind === "effect" && motionSource(intel, r.slug));
      const slug = typeof args.slug === "string" ? args.slug : "";
      if (slug) {
        const row = effects.find((r) => r.slug === slug);
        const src = row ? motionSource(intel, slug) : null;
        if (!row || !src) return fail(`Unknown effect. Effects: ${effects.map((r) => r.slug).join(", ")}.`);
        return {
          content: [
            { type: "text", text: `${row.title}: ${row.summary}\nLicence: ${row.license} (uniDev Studio). Stack: ${row.stack.join(", ")}. Live demo: ${site}${row.live_preview_url}\nThe photos in the demo are placeholders: use the app's own images. Put both files in the project and install the stack with npx expo install.` },
            { type: "text", text: `// ${src.shared.file}\n${src.shared.code}` },
            { type: "text", text: `// ${src.effect.file}\n${src.effect.code}` },
          ],
        };
      }
      const q = String(args.query ?? "").toLowerCase().split(/\s+/).filter((w) => w.length > 2);
      const score = (r: MobileRow) => q.reduce((n, w) => n + (`${r.title} ${r.summary} ${r.topic} ${r.section}`.toLowerCase().includes(w) ? 1 : 0), 0);
      const list = (q.length ? effects.map((r) => ({ r, s: score(r) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => x.r) : effects)
        .map((r) => ({ slug: r.slug, title: r.title, section: r.section, summary: r.summary, preview: r.preview_video_url ? `${site}${r.preview_video_url}` : null, live_demo: r.live_preview_url ? `${site}${r.live_preview_url}` : null }));
      return json(list.length ? { effects: list, next: "Call search_motion with a slug to get the code." } : { effects: [], note: "No effect matched. Call search_motion without a query to see them all." });
    }
    default:
      return fail(`Unknown tool: ${name}`);
  }
}

/** The Skills as MCP prompts: in agents that support prompts they show up as commands (e.g. /unidev:mobile-app-designer). */
export async function intelPrompts() {
  const intel = await getIntel();
  return intel.skills.map((s) => ({
    name: s.name,
    title: s.name.split("-").map((w) => w[0]!.toUpperCase() + w.slice(1)).join(" "),
    description: s.description,
    arguments: [{ name: "brief", description: "What the customer wants, in their own words.", required: false }],
  }));
}

export async function getIntelPrompt(userId: string, name: string, args: Record<string, unknown>) {
  const skill = skillByName(await getIntel(), name);
  if (!skill) return null;
  const allowed = await canUseIntel(userId);
  const brief = typeof args.brief === "string" && args.brief.trim() ? args.brief.trim().slice(0, 4000) : "";
  const text = allowed
    ? `Work as uniDev's ${skill.name} Skill. Follow its method below, use the uniDev tools it names (search_knowledge, read_knowledge, library_kit, search_library, search_motion) and save the result in the uniDev Studio (save_app for a new app, update_app for an existing one).\n\n${brief ? `Customer brief: ${brief}\n\n` : "Start by asking the customer for their brief.\n\n"}${skill.body}`
    : LOCKED;
  return { description: skill.description, messages: [{ role: "user", content: { type: "text", text } }] };
}
