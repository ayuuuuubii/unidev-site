/**
 * "Brief my agent": turns what the customer picked in the Studio (app, screen, element) and three short answers into a
 * clear task for their own AI agent connected to uniDev over MCP. The Skill is chosen by plain word rules, with no AI
 * call; the customer can change it. The brief names only tools the connector really has.
 */
export const SKILLS = [
  { id: "mobile-app-designer", label: "Design screens", hint: "New screens or a redesign" },
  { id: "mobile-ux-flow", label: "Flow & navigation", hint: "Steps, tabs, onboarding, checkout" },
  { id: "design-system-architect", label: "Brand & style", hint: "Colours, type, spacing, dark mode" },
  { id: "visual-quality-auditor", label: "Review & polish", hint: "Contrast, alignment, consistency" },
  { id: "react-native-implementation", label: "Build in code", hint: "React Native / Expo" },
] as const;

export type SkillId = (typeof SKILLS)[number]["id"];
export type BriefMode = "change" | "review";

const RULES: [SkillId, RegExp][] = [
  ["react-native-implementation", /\b(code|react native|expo|implement|component|export|build it|developer)\b/i],
  ["visual-quality-auditor", /\b(review|audit|check|polish|contrast|accessib\w*|align\w*|consisten\w*|spacing issues?|looks? off)\b/i],
  ["design-system-architect", /\b(colou?rs?|brand\w*|fonts?|typography|palette|theme|dark mode|logo|radius|tokens?|style guide)\b/i],
  ["mobile-ux-flow", /\b(flow|navigation|navigate|onboarding|tabs?|steps?|journey|back button|sign ?up|log ?in|checkout|menu)\b/i],
];

export function pickSkill(goal: string, mode: BriefMode): SkillId {
  const hit = RULES.find(([, re]) => re.test(goal))?.[0];
  if (hit) return hit;
  return mode === "review" ? "visual-quality-auditor" : "mobile-app-designer";
}

export type BriefInput = {
  appId: string;
  appName: string;
  studioUrl: string;
  screen?: { id: string; title: string };
  element?: string;
  goal: string;
  keep: string;
  done: string;
  mode: BriefMode;
  skill: SkillId;
};

export function buildBrief(b: BriefInput): string {
  const scope = b.screen
    ? `the "${b.screen.title}" screen (id: ${b.screen.id})${b.element ? `, the element ${b.element}` : ""}`
    : "the whole app";
  const open = b.screen ? `Call open_app with app "${b.appId}" and screens ["${b.screen.id}"].` : `Call open_app with app "${b.appId}" to see the screen list, then call it again with the ids of only the screens this task needs.`;
  const lines = [
    `uniDev task for my studio app "${b.appName || "Untitled app"}" (app id: ${b.appId}).`,
    `Studio link: ${b.studioUrl}`,
    "",
    `Method: call get_skill with name "${b.skill}" and follow it.`,
    `Scope: ${scope}.`,
    `Goal: ${b.goal.trim() || "(write what you want changed)"}`,
    `Keep as it is: ${b.keep.trim() || "everything the goal does not mention."}`,
    `Done when: ${b.done.trim() || "the goal is met on iPhone and Android and nothing else changed."}`,
    "",
    "How to work:",
    `1. ${open} Do not open other apps.`,
    "2. Use search_knowledge and read_knowledge for the rules the Skill cites. Use search_motion or library_kit only if the task needs them.",
    b.mode === "review"
      ? "3. This is a review only: do not call update_app or save_app. Reply with each problem you found, the change you propose for it, and anything you are unsure about."
      : "3. Save with update_app, passing the base_version that open_app returned and a short note of what changed. Change only what is in scope. If the save is refused because the app changed, open it again and redo the change on the new version.",
    `4. Tell me what you ${b.mode === "review" ? "found" : "changed"} and how it meets "Done when".`,
  ];
  return lines.join("\n");
}
