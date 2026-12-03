"use client";

import Image from "next/image";
import { useState } from "react";
import { Phone, MiniPhone } from "@/components/market/Phone";

/** Product page gallery: web products show one large preview with thumbnails; mobile ones show three phones. */
export function Gallery({ title, kind, shots, tone }: { title: string; kind: "mobile" | "web" | "dashboard"; shots: string[]; tone: string }) {
  const [i, setI] = useState(0);
  const mobile = kind === "mobile";
  // On mobile products the main view shows three screens starting at the chosen one.
  const trio = [0, 1, 2].map((n) => shots[(i + n) % shots.length]);
  return (
    <div className="mk-gallery">
      <div className={`mk-gallery-main ${mobile ? "is-phone" : "is-web"}`} style={{ ["--tone" as string]: tone }}>
        {mobile ? (
          <div className="mk-gallery-phones">
            {trio.map((s, n) => <Phone key={`${s}-${n}`} src={s} alt={`${title}, screen ${((i + n) % shots.length) + 1}`} sizes="(max-width: 960px) 34vw, 210px" priority={n === 0} />)}
          </div>
        ) : (
          <Image src={shots[i]} alt={`${title}, preview ${i + 1}`} width={1440} height={900} sizes="(max-width: 960px) 90vw, 760px" priority />
        )}
      </div>
      {shots.length > 1 && (
        <div className="mk-thumbs" role="group" aria-label="Previews">
          {shots.map((s, n) => (
            <button key={s} type="button" aria-pressed={n === i} aria-label={`Show preview ${n + 1}`} onClick={() => setI(n)} className={mobile ? "is-phone-thumb" : ""} style={mobile ? { background: tone } : undefined}>
              {mobile ? (
                <span style={{ position: "absolute", left: "50%", top: 8, width: "38%", translate: "-50% 0" }}><MiniPhone src={s} alt="" sizes="60px" /></span>
              ) : (
                <Image src={s} alt="" fill sizes="160px" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
