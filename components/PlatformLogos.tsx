import {
  siBigcommerce,
  siPrestashop,
  siShopify,
  siSquarespace,
  siWebflow,
  siWix,
  siWoocommerce,
  siWordpress,
  type SimpleIcon,
} from "simple-icons";

// Brand marks from simple-icons (CC0). Names and logos belong to their owners;
// they're shown here only to name the platforms, with no partnership implied.
const PLATFORMS: SimpleIcon[] = [
  siShopify,
  siWoocommerce,
  siWordpress,
  siWix,
  siSquarespace,
  siWebflow,
  siBigcommerce,
  siPrestashop,
];

export function PlatformLogos() {
  return (
    <ul className="platforms" role="list">
      {PLATFORMS.map((icon) => (
        <li key={icon.slug} className="platform" style={{ "--brand": `#${icon.hex}` } as React.CSSProperties}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={icon.path} />
          </svg>
          <span>{icon.title}</span>
        </li>
      ))}
    </ul>
  );
}
