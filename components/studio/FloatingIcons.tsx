import { FLOATING } from "./site-config";

// The real tools a studio result touches, as glass tiles floating around the hero. Decorative only.
// Positions and icons live in site-config.ts (FLOATING).
type Tile = { icon: { slug: string; hex: string; path: string }; x: string; y: string; size: number; rot: number; delay: number; wide?: boolean };

export function FloatingIcons({ mini = false }: { mini?: boolean }) {
  const tiles: Tile[] = mini ? FLOATING.phone : FLOATING.desktop;
  return (
    <div className={mini ? "st-floats-mini" : "st-floats"} aria-hidden="true">
      {tiles.map(({ icon, x, y, size, rot, delay, wide }) => (
        <span
          key={icon.slug}
          className={wide ? "st-float st-float-wide" : "st-float"}
          style={{ left: x, top: y, "--s": `${size}px`, "--rot": `${rot}deg`, "--delay": `${delay}s` } as React.CSSProperties}
        >
          <span className="st-float-tile">
            <svg viewBox="0 0 24 24" fill={`#${icon.hex}`}>
              <path d={icon.path} />
            </svg>
          </span>
        </span>
      ))}
    </div>
  );
}
