import Image from "next/image";

/** A realistic phone frame with a real screenshot of the app inside. */
export function Phone({ src, alt, sizes = "260px", priority = false, className = "" }: { src: string; alt: string; sizes?: string; priority?: boolean; className?: string }) {
  return (
    <div className={`mk-phone ${className}`}>
      <span className="mk-phone-btn is-l1" aria-hidden="true" />
      <span className="mk-phone-btn is-l2" aria-hidden="true" />
      <span className="mk-phone-btn is-r" aria-hidden="true" />
      <div className="mk-phone-screen">
        <span className="mk-phone-island" aria-hidden="true" />
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} />
      </div>
    </div>
  );
}

/** A small, simpler phone for product cards and thumbnails. */
export function MiniPhone({ src, alt, sizes = "140px" }: { src: string; alt: string; sizes?: string }) {
  return (
    <div className="mk-mini-phone">
      <span>
        <Image src={src} alt={alt} fill sizes={sizes} />
      </span>
    </div>
  );
}
