import Image from "next/image";
import Link from "next/link";
import { LEGAL, MERCHANT } from "@/lib/legal";

/** The site footer, shared by the homepage and the pricing page. */
export function SiteFooter() {
  return (
    <footer className="foot">
      <div className="foot-sky" aria-hidden="true" />
      <p className="foot-word" aria-hidden="true">uniDev</p>
      <div className="foot-fog" aria-hidden="true" />
      <div className="wrap foot-in">
        <div className="foot-brand">
          <Link className="mark" href="/" aria-label="uniDev home">
            <Image src="/unidev-logo.png" alt="uniDev" width={640} height={189} />
          </Link>
          <h2>Apps and websites, finished</h2>
          <p>Mobile app designs you can tap through, and website templates you can buy, download and put online today.</p>
          <Link className="b b-ink b-sm" href="/#apps">
            See the app designs
          </Link>
          <ul className="ud-chips" aria-label="uniDev at a glance">
            <li className="ud-chip"><span className="ud-dot" aria-hidden="true" />6 apps live</li>
            <li className="ud-chip">Pay once</li>
            <li className="ud-chip">Checkout by {MERCHANT.name}</li>
          </ul>
        </div>
        <nav className="foot-col" aria-label="Shop">
          <h3>Shop</h3>
          <ul>
            <li><Link href="/#apps">App designs</Link></li>
            <li><Link href="/#templates">Website templates</Link></li>
            <li><Link href="/pricing">Pricing</Link></li>
            <li><Link href="/#faq">Questions</Link></li>
          </ul>
        </nav>
        <nav className="foot-col" aria-label="Demos">
          <h3>Demos</h3>
          <ul>
            <li><a href="/apps/bank/index.html" target="_blank" rel="noopener">Fennec</a></li>
            <li><a href="/apps/food/index.html" target="_blank" rel="noopener">M Snack</a></li>
            <li><a href="/apps/flight/index.html" target="_blank" rel="noopener">Wayfare</a></li>
            <li><a href="/apps/kora/index.html" target="_blank" rel="noopener">Kora</a></li>
            <li><a href="/apps/stride/index.html" target="_blank" rel="noopener">Stride</a></li>
            <li><a href="/apps/vela/index.html" target="_blank" rel="noopener">Vela</a></li>
          </ul>
        </nav>
        <nav className="foot-col" aria-label="Help">
          <h3>Help</h3>
          <ul>
            <li><a href={`mailto:${LEGAL.email}`}>Contact</a></li>
            <li><Link href="/refunds">Refunds</Link></li>
            <li><Link href="/terms">Terms</Link></li>
            <li><Link href="/privacy">Privacy</Link></li>
          </ul>
        </nav>
        <p className="foot-copy">© 2026 uniDev. Payments processed by {MERCHANT.legal}, our merchant of record. Desk photo by{" "}
          <a href="https://commons.wikimedia.org/wiki/File:Oberfl%C3%A4che_Wohnzimmertisch.JPG" target="_blank" rel="noopener">Martin Lorenz</a>,{" "}
          <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>.
        </p>
      </div>
    </footer>
  );
}
