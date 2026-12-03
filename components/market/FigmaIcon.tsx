import { siFigma } from "simple-icons";

/** The Figma logo, from simple-icons (brand icons are not part of lucide). */
export function FigmaIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" role="img" aria-hidden="true" {...props}>
      <path d={siFigma.path} />
    </svg>
  );
}
