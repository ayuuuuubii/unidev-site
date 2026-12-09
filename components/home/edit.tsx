import type { ElementType, ComponentPropsWithoutRef } from "react";
import type { Section } from "./doc";
import { safeSrc } from "./doc";

/** The marks the live editor reads: data-ek is the element's key, data-ek-kind what it holds. */
export const ek = (s: Section, field?: string, kind: "text" | "image" | "box" = "box") => ({
  "data-ek": field ? `${s.id}.${field}` : s.id,
  "data-ek-kind": field ? kind : "section",
});

/** Text with line breaks ("\n") as <br>. */
export function lines(v: string | undefined) {
  const parts = (v ?? "").split("\n");
  return parts.map((p, i) => (i === 0 ? p : [<br key={i} />, p]));
}

type TProps<C extends ElementType> = { s: Section; f: string; as?: C } & Omit<ComponentPropsWithoutRef<C>, "children">;

/** An editable piece of text: renders the section's field, marked for the editor. */
export function T<C extends ElementType = "span">({ s, f, as, ...rest }: TProps<C>) {
  const Tag = (as ?? "span") as ElementType;
  return (
    <Tag {...rest} {...ek(s, f, "text")}>
      {lines(s.props[f])}
    </Tag>
  );
}

/** An editable picture. Decorative unless alt is given. */
export function Img({ s, f, alt = "", ...rest }: { s: Section; f: string } & Omit<ComponentPropsWithoutRef<"img">, "src">) {
  const src = safeSrc(s.props[f]);
  if (!src) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img {...rest} alt={alt} src={src} {...ek(s, f, "image")} />;
}
