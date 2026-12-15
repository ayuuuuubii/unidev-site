/** Soft 3D clay shapes (rendered images in /public/u), the decorations of the redesign. */
export type ShapeName = "flower" | "star" | "bolt" | "squiggle" | "heart" | "cursor" | "phone" | "cube"
  | "bag" | "lock" | "key" | "book" | "page" | "gift" | "card" | "check";

const SIZE: Record<ShapeName, [number, number]> = {
  flower: [393, 420], star: [420, 417], bolt: [281, 420], squiggle: [420, 292],
  heart: [420, 369], cursor: [313, 420], phone: [311, 420], cube: [401, 420],
  bag: [360, 420], book: [420, 299], card: [420, 322], check: [420, 357],
  gift: [403, 420], key: [377, 420], lock: [304, 420], page: [312, 420],
};

export function Shape({ shape, className, style }: { shape: ShapeName; className?: string; style?: React.CSSProperties }) {
  const [w, h] = SIZE[shape];
  return (
    // eslint-disable-next-line @next/next/no-img-element -- small decorative sprite, sized by CSS
    <img src={`/u/shape-${shape}.webp`} alt="" aria-hidden="true" width={w} height={h} draggable={false} decoding="async" className={className} style={style} />
  );
}
