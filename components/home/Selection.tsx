/**
 * Was the Figma-style selection drawn around an element (frame, handles, name and size tags, cursor). Visitors read it
 * as a bug, so it now only keeps the wrapper and its class; the props stay so existing call sites keep working.
 */
export function Selection({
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
  return <div className={`relative ${className}`}>{children}</div>;
}
