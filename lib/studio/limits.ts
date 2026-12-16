/** Shared by the studio API and the studio UI. */
export const FREE_GENERATIONS = 2;
export const STUDIO_MODELS = [
  { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5 (recommended)" },
  { id: "claude-opus-5-5", label: "Claude Opus 5.5 (best, slower)" },
  { id: "claude-haiku-5-5", label: "Claude Haiku 5.5 (fastest)" },
] as const;

/** Where the customer's own Claude key and model are kept: in their browser only (localStorage), never on uniDev's servers. */
export const STUDIO_KEY_STORAGE = "unidev-anthropic-key";
export const STUDIO_MODEL_STORAGE = "unidev-studio-model";
export const STUDIO_KEY_RE = /^sk-ant-[\w-]{20,}$/;
