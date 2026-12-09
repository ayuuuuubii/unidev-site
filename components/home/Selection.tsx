/**
 * The Figma-style selection drawn around an element (the page's signature): blue frame, four handles, a name tag,
 * a size tag and a cursor. Decorative only. `delay` is when it appears (seconds), as on the Figma timeline.
 */
export function Selection({
  label,
  size,
  extra,
  delay = 1.3,
  sizeSide = "bottom",
  className = "",
  children,
}: {
  label: string;
  size: string;
  extra?: string;
  delay?: number;
  sizeSide?: "bottom" | "right" | "bottom-left";
  className?: string;
  children: React.ReactNode;
}) {
  const sizePos =
    sizeSide === "right"
      ? "left-[calc(100%+8px)] top-1/2 -translate-y-1/2"
      : sizeSide === "bottom-left"
        ? "left-[-2.5px] top-[calc(100%+8px)]"
        : "left-1/2 -translate-x-1/2 top-[calc(100%+8px)]";
  return (
    <div className={`relative ${className}`}>
      {children}
      <div
        aria-hidden="true"
        className="h-sel pointer-events-none absolute -inset-1 hidden rounded-[3px] border-[1.5px] border-[#1a1aff] md:block"
        style={{ animationDelay: `${delay}s` }}
      >
        {["left-[-5.5px] top-[-5.5px]", "right-[-5.5px] top-[-5.5px]", "left-[-5.5px] bottom-[-5.5px]", "right-[-5.5px] bottom-[-5.5px]"].map((p) => (
          <span key={p} className={`absolute ${p} size-2 border-[1.5px] border-[#1a1aff] bg-white`} />
        ))}
        <Tag className="left-[-2.5px] top-[-23.5px]">{label}</Tag>
        {extra && <Tag className="right-[-2.5px] top-[-23.5px]">{extra}</Tag>}
        <Tag className={sizePos}>{size}</Tag>
        <img src="/home/cursor.svg" alt="" width={22} height={24} className="h-cursor absolute right-[-4px] bottom-[-26px]" />
      </div>
    </div>
  );
}

function Tag({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className={`absolute whitespace-nowrap rounded-[3px] bg-[#1a1aff] px-1.5 py-0.5 text-[11px] font-medium leading-normal text-white ${className}`}>
      {children}
    </span>
  );
}
