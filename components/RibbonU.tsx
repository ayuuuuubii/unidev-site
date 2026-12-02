/**
 * The uniDev U drawn as a ribbon: a thick gradient stroke unfurls along the U, then the diagonal
 * fold from the logo settles on the right leg. Pure SVG + CSS, so it plays at first paint.
 */
export function RibbonU({ className = "" }: { className?: string }) {
  return (
    <svg className={`ribbon-u ${className}`} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="ru-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1f6bff" />
          <stop offset="0.5" stopColor="#9b2cf2" />
          <stop offset="0.78" stopColor="#e2389f" />
          <stop offset="1" stopColor="#ff6a4d" />
        </linearGradient>
        <mask id="ru-mask" maskUnits="userSpaceOnUse">
          <path className="ru-draw" d="M21 0 V52 A29 29 0 0 0 79 52 V0" pathLength={1} fill="none" stroke="#fff" strokeWidth="26" />
        </mask>
      </defs>
      <g mask="url(#ru-mask)">
        <path d="M8 6h26v46a16 16 0 0 0 32 0V6h26v46a42 42 0 0 1-84 0z" fill="url(#ru-grad)" />
      </g>
      <path className="ru-fold" d="M66 52V6h26v46a42 42 0 0 1-12.3 29.7L54.2 63.4A16 16 0 0 0 66 52z" fill="#000" />
    </svg>
  );
}
