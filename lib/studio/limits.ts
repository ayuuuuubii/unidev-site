/** Shared by the studio API and the studio UI. */
export const FREE_GENERATIONS = 2;
export const STUDIO_MODELS = [
  { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5 (recommended)" },
  { id: "claude-opus-5-5", label: "Claude Opus 5.5 (best, slower)" },
  { id: "claude-haiku-5-5", label: "Claude Haiku 5.5 (fastest)" },
] as const;
