import Image from "next/image";
import { Activity, ArrowRight, Shirt, Sparkles } from "lucide-react";

/* The three newest apps, shown on the strip under the photo. */
const NEW_APPS = [
  { id: "kora", name: "Kora", kind: "AI assistant app", Icon: Sparkles, tone: "kora" },
  { id: "stride", name: "Stride", kind: "Fitness app", Icon: Activity, tone: "stride" },
  { id: "vela", name: "Vela", kind: "Fashion shop app", Icon: Shirt, tone: "vela" },
] as const;

/**
 * The homepage hero: a walnut desk in afternoon light with the real work lying on it, the M Snack app running on a
 * phone and the Agency template printed and clipped. Under it, the strip of the newest apps.
 * Everything enters once on load (CSS, workbench.css); nothing moves with the scroll.
 */
export function WorkbenchHero() {
  return (
    <section className="wb" aria-labelledby="hero-title" data-enter>
      <div className="wb-photo">
        <picture>
          <source media="(max-width: 860px)" srcSet="/hero/walnut-1200.webp" />
          <img src="/hero/walnut-2400.webp" alt="" className="wb-wood" fetchPriority="high" />
        </picture>
        <div className="wb-light" aria-hidden="true" />
        <svg className="wb-leaves" viewBox="0 0 1000 600" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">
          <defs>
            <filter id="wb-soft" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="14" />
            </filter>
          </defs>
          <g filter="url(#wb-soft)" fill="#1c0e04">
            <path d="M700 -20 C760 40 820 60 900 70 C860 20 800 -10 700 -20Z" />
            <path d="M780 90 C820 150 880 170 960 160 C920 110 860 90 780 90Z" />
            <path d="M620 40 C640 110 690 150 760 170 C740 110 690 60 620 40Z" />
            <path d="M880 210 C900 270 950 300 1010 300 C990 250 940 220 880 210Z" />
            <path d="M540 -10 C580 40 630 60 690 60 C660 20 610 0 540 -10Z" />
            <path d="M960 20 C980 80 1020 110 1060 120 L1060 40Z" />
            <path d="M430 30 C470 70 520 80 570 70 C540 40 490 25 430 30Z" />
          </g>
        </svg>

        <div className="wrap wb-in">
          <div className="wb-copy">
            <h1 id="hero-title">
              <span className="wb-line"><span>Fresh from the</span></span>
              <span className="wb-line"><span>workbench.</span></span>
            </h1>
            <svg className="wb-stroke" viewBox="0 0 320 26" aria-hidden="true">
              <path d="M6 20 C80 8 170 4 314 10" />
              <path d="M60 23 C130 15 200 12 280 15" />
            </svg>
            <p className="wb-lead">
              Interactive app designs and website templates. Six apps for iOS and Android you can tap through before
              you buy.
            </p>
            <a className="wb-cta" href="#apps">
              Explore the collection
              <ArrowRight aria-hidden="true" />
            </a>
          </div>

          <div className="wb-desk" aria-hidden="true">
            <div className="wb-cup">
              <span className="wb-cup-coffee" />
            </div>
            <div className="wb-note" />
            <div className="wb-pen" />
            <div className="wb-print">
              <span className="wb-clip" />
              <Image src="/shots/agency-light-desktop.webp" alt="" width={1440} height={900} sizes="560px" priority />
            </div>
            <div className="wb-phone">
              <div className="wb-phone-screen">
                <iframe src="/apps/food/index.html?embed=1&start=home" title="M Snack app demo" tabIndex={-1} loading="eager" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="wb-strip">
        <div className="wrap wb-strip-in">
          <h2 className="wb-strip-title">On the desk</h2>
          <ul className="wb-apps" role="list">
            {NEW_APPS.map(({ id, name, kind, Icon, tone }) => (
              <li key={id}>
                <a href={`/apps/${id}/index.html`} target="_blank" rel="noopener" className="wb-app">
                  <span className={`wb-app-ic wb-app-${tone}`}>
                    <Icon aria-hidden="true" />
                  </span>
                  <span className="wb-app-txt">
                    <strong>{name}</strong>
                    <span>{kind}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <a className="wb-all" href="#apps">
            View all apps
            <ArrowRight aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
