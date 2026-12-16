import "server-only";
import { isPro } from "@/lib/pro";
import { z } from "zod";
import { AUDITOR, cleanHtml, DESIGNER, PlanSchema, SCREEN_RULES, type Doc } from "@/lib/studio/pipeline";
import { createProject, freeLeft, ownedProject, saveVersion, version } from "@/lib/studio/store";
import { estimateEdit, estimateGeneration, fmt, tokensOf } from "@/lib/studio/tokens";
import { REF_APPS, refById } from "@/components/studio-app/launch";
import { siteUrl } from "@/lib/polar";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { buildKit, creditsFromHtml, planDirection } from "@/lib/library/assist";
import { directionPrompt } from "@/lib/library/ai/design";
import { kitForAssistant } from "@/lib/library/kit";

/*
 * The studio on the uniDev connector (generation-plan.md, step E). Here the customer's own Claude is the designer:
 * uniDev pays for no model call. generate_app hands Claude the same instructions the website pipeline uses, Claude
 * writes the plan and the 6 screens, and save_app checks them, saves the project and counts the free generation
 * exactly like the website. The customer then opens the app in the studio to look at it and keep editing.
 */

const MAX_DOC = 2_000_000;

export const STUDIO_TOOLS = [
  {
    name: "generate_app",
    title: "Design a mobile app",
    description:
      "Starts a new mobile app design in the uniDev Studio from the customer's idea. Returns the uniDev designer instructions, the plan format and the screen rules (and the reference app's cover image when one is chosen). Follow them to write the plan and 6 screens yourself, then call save_app. Uses one of the customer's 2 free generations when saved.",
    inputSchema: {
      type: "object",
      properties: {
        idea: { type: "string", description: "The customer's app idea, in their own words." },
        reference: { type: "string", enum: REF_APPS.map((a) => a.id), description: `Optional reference app for quality and feel: ${REF_APPS.map((a) => `${a.id} (${a.name}, ${a.kind})`).join(", ")}.` },
      },
      required: ["idea"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "save_app",
    title: "Save the app to the studio",
    description:
      "Saves an app designed with generate_app: the plan and exactly 6 screens, each a complete HTML document following the screen rules. uniDev checks every screen, saves the project under the customer's My projects, counts one free generation and returns the studio link.",
    inputSchema: {
      type: "object",
      properties: {
        idea: { type: "string", description: "The same idea passed to generate_app." },
        reference: { type: "string", enum: REF_APPS.map((a) => a.id) },
        seed: { type: "integer", description: "The seed generate_app returned (kept so the app's design and picks can be reproduced)." },
        design: { type: "object", description: "The design object generate_app returned (archetype, mood, shape, elevation, density, motion).", properties: { archetype: { type: "string" }, mood: { type: "string" }, shape: { type: "string" }, elevation: { type: "string" }, density: { type: "string" }, motion: { type: "string" } }, additionalProperties: false },
        plan: { type: "object", description: "The plan, in the format generate_app returned." },
        screens: {
          type: "array",
          minItems: 6,
          maxItems: 6,
          items: {
            type: "object",
            properties: { id: { type: "string" }, title: { type: "string" }, html: { type: "string" } },
            required: ["id", "title", "html"],
            additionalProperties: false,
          },
          description: "One entry per plan screen, same ids and order as the plan.",
        },
      },
      required: ["idea", "plan", "screens"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
  {
    name: "library_kit",
    title: "Get library components for an app",
    description:
      "Call after writing the plan (generate_app step 1b), or before changing an app. Reads the plan and returns the app's design system, real open-source components from the uniDev library for the parts the app needs (up to 3 quality-ranked candidates per part, with their HTML, CSS and credit comment), references to rebuild in HTML/CSS, and one icon set with the icons its screens need. Pick one candidate per part, adapt it to the plan tokens and keep its credit comment. Picks change between apps and skip what this customer used recently.",
    inputSchema: {
      type: "object",
      properties: {
        plan: { type: "object", description: "The plan (same format as for save_app), or at least appName, summary, tabs and screens." },
        request: { type: "string", description: "Optional: a change request, to get parts for that change only." },
        seed: { type: "integer", description: "The seed generate_app returned." },
        design: { type: "object", description: "The design object generate_app returned (archetype, mood, shape, elevation, density, motion).", properties: { archetype: { type: "string" }, mood: { type: "string" }, shape: { type: "string" }, elevation: { type: "string" }, density: { type: "string" }, motion: { type: "string" } }, additionalProperties: false },
      },
      required: ["plan"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "list_my_apps",
    title: "List my studio apps",
    description: "Lists the apps the customer designed in the uniDev Studio, newest first, with their ids and studio links. Use an id with open_app.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "open_app",
    title: "Open an app from the studio",
    description: "Opens one of the customer's studio apps at its latest version: the plan (design system, tabs, screens), the list of screens with their sizes, the edit rules and the expected token cost of a change. Pass screen ids to also get their HTML; read only the screens the change needs. Then call update_app.",
    inputSchema: {
      type: "object",
      properties: {
        app: { type: "string", description: "The app's id or studio link, from list_my_apps." },
        screens: { type: "array", items: { type: "string" }, maxItems: 12, description: "Optional: ids of the screens whose HTML you need." },
      },
      required: ["app"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "update_app",
    title: "Save a change to a studio app",
    description: "Saves your change to a studio app as a new version: the screens you changed or added (complete HTML documents following the screen rules), the screens to remove, and the plan if it changed. uniDev checks every screen, keeps the other screens as they are, and the customer sees the new version in the studio right away (Undo brings back the one before). Changes are free.",
    inputSchema: {
      type: "object",
      properties: {
        app: { type: "string", description: "The app's id or studio link." },
        base_version: { type: "integer", description: "The version open_app returned. The save is refused if the app changed since, so nothing is overwritten." },
        note: { type: "string", description: "What changed, in a few words, as the customer would say it." },
        screens: {
          type: "array",
          maxItems: 12,
          items: { type: "object", properties: { id: { type: "string" }, title: { type: "string" }, html: { type: "string" } }, required: ["id", "html"], additionalProperties: false },
          description: "Changed or new screens. A new id adds a screen at the end.",
        },
        remove: { type: "array", items: { type: "string" }, maxItems: 11, description: "Optional: ids of screens to remove." },
        plan: { type: "object", description: "Optional: the full updated plan, when the design system, tabs or screen list changed." },
      },
      required: ["app", "base_version", "note"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
] as const;

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const appId = (v: unknown) => (typeof v === "string" ? v.match(UUID)?.[0] ?? null : null);

type Content = { type: "text"; text: string } | { type: "image"; data: string; mimeType: string };
type Result = { content: Content[]; isError?: boolean; structuredContent?: Record<string, unknown> };
const fail = (t: string): Result => ({ content: [{ type: "text", text: t }], isError: true });
const json = (v: Record<string, unknown>): Result => ({ content: [{ type: "text", text: JSON.stringify(v, null, 2) }], structuredContent: v });

const IdeaSchema = z.string().trim().min(3).max(4000);
const ScreenIn = z.object({ id: z.string().min(1).max(60), title: z.string().min(1).max(120), html: z.string().min(1) });

async function coverImage(slug: string): Promise<Content | null> {
  try {
    const res = await fetch(`${siteUrl()}/previews/${slug}/cover.webp`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.length < 1_500_000 ? { type: "image", data: buf.toString("base64"), mimeType: "image/webp" } : null;
  } catch {
    return null;
  }
}

/** The design summary the assistant passes back (short strings only). */
function designIn(v: unknown) {
  if (!v || typeof v !== "object") return undefined;
  const o = v as Record<string, unknown>;
  const str = (k: string) => (typeof o[k] === "string" ? (o[k] as string).slice(0, 80) : "");
  const d = { archetype: str("archetype"), mood: str("mood"), shape: str("shape"), elevation: str("elevation"), density: str("density"), motion: str("motion") };
  return d.archetype ? d : undefined;
}

const zodIssues = (e: z.ZodError) => e.issues.slice(0, 8).map((i) => `${i.path.join(".") || "plan"}: ${i.message}`).join("; ");

export async function callStudioTool(userId: string, name: string, args: Record<string, unknown>): Promise<Result> {
  switch (name) {
    case "generate_app": {
      const idea = IdeaSchema.safeParse(args.idea);
      if (!idea.success) return fail("Give the app idea in a few words (3 to 4000 characters).");
      // uniDev Pro members design without a limit: their agent does the work on their own AI account.
      const member = await isPro(userId);
      const left = member ? null : await freeLeft(userId);
      if (!member && left === null) return fail("Could not check your free generations. Try again in a moment.");
      if (!member && (left ?? 0) <= 0) return fail(`You have used your 2 free generations. uniDev Pro gives you unlimited apps with your agent: ${siteUrl()}/pro. You can keep editing your apps in the studio: ${siteUrl()}/account/projects`);
      const ref = args.reference ? refById(String(args.reference)) : null;
      const dir = await planDirection({ idea: idea.data, userId }).catch(() => null);
      const design = dir ? { archetype: dir.archetype.name, mood: dir.mood, shape: dir.shape, elevation: dir.elevation, density: dir.density, motion: dir.motion } : null;
      const brief = [
        DESIGNER,
        `## Step 1: the plan\nWrite a plan for this app as JSON matching this schema. Exactly 6 screens; ids in kebab-case.\n${JSON.stringify(z.toJSONSchema(PlanSchema))}`,
        ...(dir ? [directionPrompt(dir)] : []),
        `## Step 1b: design system and library components\nCall library_kit with your plan${dir ? `, seed ${dir.seed} and the design object above` : ""}. It returns the app's design system (follow it on every screen), real open-source components (buttons, fields, cards, toggles…), references to rebuild in plain HTML/CSS, and one icon set chosen for this app. Pick one candidate per part, adapt it to the design system and keep its credit comment in the screens: the credits are saved with the app.${dir ? ` Put the comment <!-- uniDev kit: seed ${dir.seed} --> once in the <head> of every screen.` : ""}`,
        `## Step 2: the 6 screens\nWrite each screen from the plan as one HTML document, following these rules:\n${SCREEN_RULES}`,
        `## Step 3: check your work\nBefore saving, review every screen as the auditor would and fix what fails:\n${AUDITOR}`,
        "## Step 4: save\nCall save_app with the idea, the seed, the design object, the plan and the 6 screens (same ids and order as the plan). Then give the customer the studio link it returns.",
      ].join("\n\n");
      const est = await estimateGeneration();
      const briefTokens = tokensOf(brief);
      const tokens = { estimated_total: `about ${fmt(est.low)} to ${fmt(est.high)} tokens in your agent`, uniDev_sends: `${fmt(briefTokens)} tokens of instructions now, about 6k with library_kit`, you_write: `about ${fmt(est.output)} tokens (plan and 6 screens)`, note: "Tell the customer this estimate before you start. Your agent's own instructions and thinking come on top." };
      const content: Content[] = [{ type: "text", text: JSON.stringify({ idea: idea.data, reference: ref ? `${ref.name} (${ref.kind}): use the image below for quality and feel only, never copy it` : null, free_generations_left: member ? "unlimited (uniDev Pro)" : left, seed: dir?.seed ?? null, design, tokens }, null, 2) }, { type: "text", text: brief }];
      if (ref) {
        const img = await coverImage(ref.slug);
        if (img) content.push(img);
      }
      return { content };
    }

    case "save_app": {
      const idea = IdeaSchema.safeParse(args.idea);
      if (!idea.success) return fail("Pass the same idea you gave generate_app.");
      const plan = PlanSchema.safeParse(args.plan);
      if (!plan.success) return fail(`The plan does not match the format: ${zodIssues(plan.error)}. Fix it and call save_app again.`);
      if (plan.data.screens.length !== 6) return fail("The plan must have exactly 6 screens.");
      const list = z.array(ScreenIn).length(6).safeParse(args.screens);
      if (!list.success) return fail("Send exactly 6 screens, each with an id, a title and its HTML.");
      const ids = plan.data.screens.map((s) => s.id);
      if (list.data.some((s, i) => s.id !== ids[i])) return fail(`The screens must follow the plan's ids and order: ${ids.join(", ")}.`);

      const screens: Doc["screens"] = [];
      const problems: string[] = [];
      for (const s of list.data) {
        const { html, problems: p } = cleanHtml(s.html);
        p.forEach((x) => problems.push(`${s.id}: ${x}`));
        screens.push({ id: s.id, title: s.title, html });
      }
      if (problems.length) return fail(`Fix these screens, then call save_app again:\n- ${problems.join("\n- ")}`);
      const seed = Number.isInteger(args.seed) && (args.seed as number) > 0 ? (args.seed as number) : 0;
      const savedDesign = designIn(args.design);
      const credits = await creditsFromHtml(screens.map((s) => s.html), seed, plan.data.tokens).catch(() => null);
      const library = credits ? { ...credits, design: savedDesign ?? credits.design } : null;
      const doc: Doc = { plan: plan.data, screens, library };
      if (JSON.stringify(doc).length > MAX_DOC) return fail("The app is larger than 2 MB. Simplify the screens and call save_app again.");

      const member = await isPro(userId);
      const left = member ? null : await freeLeft(userId);
      if (!member && left === null) return fail("Could not check your free generations. Try again in a moment.");
      if (!member && (left ?? 0) <= 0) return fail(`You have used your 2 free generations. uniDev Pro gives you unlimited apps with your agent: ${siteUrl()}/pro`);
      const ref = args.reference ? refById(String(args.reference)) : null;
      // Estimated: what uniDev sent (the generate_app brief and a typical library kit) and what the agent wrote.
      const spent = { input: tokensOf(DESIGNER + SCREEN_RULES + AUDITOR) + 2500 + 6000, output: tokensOf(JSON.stringify({ plan: plan.data, screens })), source: "estimated" as const };
      const saved = await createProject({ userId, idea: idea.data, referenceApp: ref?.id ?? null, doc, provider: "connector", model: "customer-agent", tokens: spent, kind: member ? "pro" : "free" });
      if ("error" in saved) return fail(saved.error === "limit" ? `You have used your 2 free generations. uniDev Pro gives you unlimited apps: ${siteUrl()}/pro` : "The app could not be saved right now. Try again in a moment.");
      const projectId = saved.id;
      return json({ saved: true, app: plan.data.appName, studio_url: `${siteUrl()}/studio/p/${projectId}`, app_id: projectId, version: 1, free_generations_left: member ? "unlimited (uniDev Pro)" : Math.max(0, (left ?? 1) - 1), tokens: { estimated: spent.input + spent.output, input: spent.input, output: spent.output, note: "Estimate of what uniDev sent and what you wrote; shown in the studio's Tokens panel." }, library_credits: library ? [...library.credits.map((c) => `${c.title}${c.author ? ` by ${c.author}` : ""} (${c.license})`), ...(library.icons ? [`${library.icons.set} icons (${library.icons.license})`] : []), ...(library.fonts ?? []).map((f) => `${f.family} font (${f.license})`)] : [], note: "Open the studio link to see the screens on iPhone and Android and ask for changes." });
    }

    case "library_kit": {
      const p = args.plan as Record<string, unknown> | undefined;
      if (!p || typeof p !== "object" || !Array.isArray(p.screens)) return fail("Pass the plan, with its screens.");
      const request = typeof args.request === "string" ? args.request.slice(0, 2000) : undefined;
      const seed = Number.isInteger(args.seed) && (args.seed as number) > 0 ? (args.seed as number) : undefined;
      const kit = await buildKit({ plan: p as never, extra: request, userId, perNeed: 3, maxNeeds: request ? 3 : 6, seed, saved: designIn(args.design) });
      if (!kit.components.length && !kit.icons.length) return json({ note: "No library parts matched this plan. Design the screens from scratch." });
      return { content: [{ type: "text", text: kitForAssistant(kit) }], structuredContent: { seed: kit.seed, design: kit.design ? { archetype: kit.design.archetype.name, mood: kit.design.mood } : null, references: (kit.references ?? []).map((r) => r.slug), parts: kit.components.map((c) => ({ need: c.need, candidates: [c, ...(kit.alternatives[c.need] ?? [])].map((x) => x.slug) })), icon_set: kit.iconSet?.name ?? null } };
    }

    case "list_my_apps": {
      const { data, error } = await supabaseAdmin().from("studio_projects").select("id, title, updated_at").eq("user_id", userId).order("updated_at", { ascending: false }).limit(50);
      if (error) return fail("Could not load your apps. Try again in a moment.");
      const apps = (data ?? []).map((p) => ({ id: p.id, title: p.title, edited: p.updated_at, studio_url: `${siteUrl()}/studio/p/${p.id}` }));
      return json(apps.length ? { apps } : { apps, note: "No apps yet. Use generate_app to design one." });
    }

    case "open_app": {
      const id = appId(args.app);
      const project = id ? await ownedProject(userId, id) : null;
      if (!project) return fail("No app with that id in your studio. Call list_my_apps for the ids.");
      const latest = await version(project.id);
      if (!latest) return fail("This app has no saved version yet.");
      const want = new Set(Array.isArray(args.screens) ? (args.screens as unknown[]).map(String) : []);
      const appChars = JSON.stringify(latest.doc).length;
      const est = estimateEdit(appChars, Math.max(1, want.size));
      const index = latest.doc.screens.map((s) => ({ id: s.id, title: s.title, kb: Math.round(s.html.length / 1024) }));
      const content: Content[] = [
        { type: "text", text: JSON.stringify({ app_id: project.id, title: project.title, version: latest.n, studio_url: `${siteUrl()}/studio/p/${project.id}`, screens: index, tokens: { per_change: `about ${fmt(est.total)} tokens for ${Math.max(1, want.size)} screen${want.size > 1 ? "s" : ""} (read and rewrite)`, note: "Read only the screens the change needs." } }, null, 2) },
        { type: "text", text: `## The plan\n${JSON.stringify(latest.doc.plan)}` },
        { type: "text", text: `## Edit rules\nKeep the plan's design system on every screen. Change only what the customer asked for. Every changed screen is one complete HTML document:\n${SCREEN_RULES}\n\nBefore saving, check each changed screen as the auditor would:\n${AUDITOR}\n\nThen call update_app with app ${project.id}, base_version ${latest.n}, a short note and the changed screens.` },
      ];
      for (const s of latest.doc.screens) if (want.has(s.id)) content.push({ type: "text", text: `## Screen ${s.id}: ${s.title}\n${s.html}` });
      const missing = [...want].filter((w) => !latest.doc.screens.some((s) => s.id === w));
      if (missing.length) content.push({ type: "text", text: `No screen with id: ${missing.join(", ")}.` });
      return { content };
    }

    case "update_app": {
      const id = appId(args.app);
      const project = id ? await ownedProject(userId, id) : null;
      if (!project) return fail("No app with that id in your studio. Call list_my_apps for the ids.");
      const latest = await version(project.id);
      if (!latest) return fail("This app has no saved version yet.");
      if (args.base_version !== latest.n) return fail(`The app changed since you opened it (now version ${latest.n}). Call open_app again and redo the change on the latest version.`);
      const note = typeof args.note === "string" ? args.note.trim().slice(0, 300) : "";
      if (!note) return fail("Say what changed in a few words (note).");
      const incoming = z.array(z.object({ id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,59}$/), title: z.string().max(120).optional(), html: z.string().min(1) })).max(12).safeParse(args.screens ?? []);
      if (!incoming.success) return fail("Each screen needs an id (kebab-case) and its complete HTML.");
      const remove = new Set(Array.isArray(args.remove) ? (args.remove as unknown[]).map(String) : []);
      let plan = latest.doc.plan;
      if (args.plan !== undefined) {
        const parsed = PlanSchema.safeParse(args.plan);
        if (!parsed.success) return fail(`The plan does not match the format: ${zodIssues(parsed.error)}.`);
        plan = parsed.data;
      }
      const problems: string[] = [];
      const changed = new Map<string, { title?: string; html: string }>();
      for (const s of incoming.data) {
        const { html, problems: p } = cleanHtml(s.html);
        p.forEach((x) => problems.push(`${s.id}: ${x}`));
        changed.set(s.id, { title: s.title, html });
      }
      if (problems.length) return fail(`Fix these screens, then call update_app again:\n- ${problems.join("\n- ")}`);
      if (!changed.size && !remove.size && args.plan === undefined) return fail("Nothing to save: send changed screens, screens to remove or an updated plan.");
      const screens: Doc["screens"] = latest.doc.screens
        .filter((s) => !remove.has(s.id))
        .map((s) => (changed.has(s.id) ? { id: s.id, title: changed.get(s.id)!.title ?? s.title, html: changed.get(s.id)!.html } : s));
      for (const [sid, s] of changed) if (!latest.doc.screens.some((x) => x.id === sid)) screens.push({ id: sid, title: s.title ?? sid, html: s.html });
      if (screens.length < 1) return fail("An app needs at least one screen.");
      if (screens.length > 12) return fail("An app can have at most 12 screens.");
      const doc: Doc = { ...latest.doc, plan, screens };
      if (JSON.stringify(doc).length > MAX_DOC) return fail("The app would be larger than 2 MB. Simplify the screens.");
      const written = [...changed.values()].reduce((n, s) => n + s.html.length, 0) + (args.plan !== undefined ? JSON.stringify(plan).length : 0);
      const read = latest.doc.screens.filter((s) => changed.has(s.id)).reduce((n, s) => n + s.html.length, 0) + JSON.stringify(latest.doc.plan).length + (DESIGNER + SCREEN_RULES + AUDITOR).length;
      const spent = { input: Math.ceil(read / 3.6), output: Math.ceil(written / 3.6), source: "estimated" as const };
      const saved = await saveVersion(project.id, latest.n, doc, "ai", note, spent);
      if (!saved) return fail("The app changed while you were saving. Call open_app again and redo the change.");
      await supabaseAdmin().from("studio_projects").update({ updated_at: new Date().toISOString(), ...(plan.appName && plan.appName !== project.title ? { title: plan.appName.slice(0, 120) } : {}) }).eq("id", project.id);
      return json({ saved: true, version: saved.n, changed: [...changed.keys()], removed: [...remove], studio_url: `${siteUrl()}/studio/p/${project.id}`, tokens: { estimated: spent.input + spent.output, input: spent.input, output: spent.output }, note: "The customer sees this version in the studio now; Undo there brings back the one before." });
    }

    default:
      return fail(`Unknown tool: ${name}`);
  }
}
