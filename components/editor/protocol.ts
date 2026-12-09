import type { HomeDoc } from "@/components/home/doc";

/** Messages between the editor and its canvas (the iframe). Both sides check the origin and src: "ued". */
export type ToCanvas = { type: "doc"; doc: HomeDoc } | { type: "select"; key: string | null; scroll?: boolean };
export type FromCanvas =
  | { type: "ready" }
  | { type: "select"; key: string | null; kind: string; computed: Record<string, string> }
  | { type: "editing"; key: string }
  | { type: "text"; key: string; value: string | null }
  | { type: "key"; key: string; mod: boolean; shift: boolean };

/** Computed values the style panel shows as placeholders. */
export const STYLE_PROPS_SHOWN = [
  "color", "background-color", "font-size", "font-weight", "line-height", "letter-spacing", "text-align", "text-transform",
  "padding", "margin", "gap", "border-radius", "border", "box-shadow", "opacity", "display", "width", "max-width", "min-height",
] as const;
