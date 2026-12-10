import type { Doc } from "./pipeline";

/** The screens of a saved app for the prototype player, each with the tab it belongs to (for tab bar navigation). */
export function protoScreens(doc: Doc) {
  return doc.screens.map((s) => ({ id: s.id, title: s.title, html: s.html, tab: doc.plan.screens.find((p) => p.id === s.id)?.tab ?? "none" }));
}
