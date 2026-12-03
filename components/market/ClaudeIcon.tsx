import { siClaude } from "simple-icons";

/** The Claude logo in its brand colour, shown next to every "use with Claude" link. */
export function ClaudeIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill={`#${siClaude.hex}`} role="img" aria-hidden="true" {...props}>
      <path d={siClaude.path} />
    </svg>
  );
}
