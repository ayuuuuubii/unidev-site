import { siFigma } from "simple-icons";

/**
 * The Figma logo. In colour by default (the five-shape mark), so a Figma link is recognisable at a glance;
 * `mono` draws it in the text colour, for small menus.
 */
export function FigmaIcon({ mono, ...props }: React.SVGProps<SVGSVGElement> & { mono?: boolean }) {
  if (mono) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" role="img" aria-hidden="true" {...props}>
        <path d={siFigma.path} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 38 57" role="img" aria-hidden="true" {...props}>
      <path fill="#1ABCFE" d="M19 28.5a9.5 9.5 0 1 1 19 0 9.5 9.5 0 0 1-19 0z" />
      <path fill="#0ACF83" d="M0 47.5A9.5 9.5 0 0 1 9.5 38H19v9.5a9.5 9.5 0 1 1-19 0z" />
      <path fill="#FF7262" d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19z" />
      <path fill="#F24E1E" d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5z" />
      <path fill="#A259FF" d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5z" />
    </svg>
  );
}
