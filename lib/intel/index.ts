import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";

/**
 * uniDev's own intelligence for customers' AI agents: the Skills, the Knowledge Base and the React Native motion
 * effects. Stored in the private Supabase table intel_bundle (uploaded by scripts/sync-intel.mjs), never in the
 * public repository, and served through the connector only.
 *
 * Protection: an agent gets the passages its task needs, never the whole base at once. search_knowledge returns short
 * excerpts, read_knowledge returns at most READ_MAX records per call, and knowledge calls are capped per customer.
 */

export type Skill = { name: string; description: string; version: string; body: string };
export type Knowledge = { id: string; title: string; domain: string; platform: string; tasks: string[]; kind: string; confidence: string; body: string };
type Motion = { file: string; code: string };
export type Intel = { syncedAt: string; skills: Skill[]; knowledge: Knowledge[]; motion: Record<string, Motion>; motionShared: Motion | null };

export const READ_MAX = 4;
/** The Skills by name, so tool definitions don't need a database read. Keep in step with uni-dev-intelligence/skills. */
export const SKILL_NAMES = ["design-system-architect", "mobile-app-designer", "mobile-ux-flow", "react-native-implementation", "visual-quality-auditor"] as const;

const EMPTY: Intel = { syncedAt: "", skills: [], knowledge: [], motion: {}, motionShared: null };

export async function getIntel(): Promise<Intel> {
  "use cache";
  cacheLife("hours");
  cacheTag("intel");
  const { data, error } = await supabaseAdmin().from("intel_bundle").select("data").eq("id", "current").maybeSingle();
  if (error || !data) return EMPTY;
  return data.data as Intel;
}

/**
 * Who may use the Skills and the Knowledge Base. Open to every signed-in customer for now; once the plans are live,
 * this is the one place that limits them to Pro and Max.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the user id is used once plans are live
export async function canUseIntel(_userId: string): Promise<boolean> {
  return true;
}

// Knowledge calls: 20 a minute per customer, on top of the connector's general limit.
const calls = new Map<string, number[]>();
export function knowledgeLimited(userId: string) {
  const now = Date.now();
  const recent = (calls.get(userId) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 20) { calls.set(userId, recent); return true; }
  recent.push(now);
  if (calls.size > 5000) calls.clear();
  calls.set(userId, recent);
  return false;
}

export const skillByName = (i: Intel, name: string) => i.skills.find((s) => s.name === name) ?? null;
export const knowledgeById = (i: Intel, id: string) => i.knowledge.find((k) => k.id === id) ?? null;

const words = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9\s-]/g, " ").split(/[\s-]+/).filter((w) => w.length > 2);

/** Knowledge records ranked for a query: title and tasks count most, then domain, then the text. */
export function searchKnowledge(i: Intel, query: string, opts: { domain?: string; platform?: string; limit?: number } = {}) {
  const q = [...new Set(words(query))];
  const limit = Math.min(Math.max(opts.limit ?? 8, 1), 12);
  return i.knowledge
    .filter((k) => (!opts.domain || k.domain.startsWith(opts.domain)) && (!opts.platform || k.platform === opts.platform || k.platform === "cross"))
    .map((k) => {
      const title = words(k.title), tasks = words(k.tasks.join(" ")), domain = words(k.domain), body = words(k.body);
      let score = 0;
      for (const w of q) {
        if (title.includes(w)) score += 6;
        if (tasks.includes(w)) score += 4;
        if (domain.includes(w)) score += 3;
        score += Math.min(body.filter((b) => b === w || b.startsWith(w)).length, 4);
      }
      return { k, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ k }) => ({ id: k.id, title: k.title, domain: k.domain, platform: k.platform, kind: k.kind, excerpt: excerpt(k.body) }));
}

function excerpt(body: string) {
  const first = body.split(/\n\s*\n/)[0] ?? body;
  const text = first.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
  return text.length > 260 ? `${text.slice(0, 257)}…` : text;
}

export function motionSource(i: Intel, slug: string) {
  const m = i.motion[slug];
  return m && i.motionShared ? { effect: m, shared: i.motionShared } : null;
}
