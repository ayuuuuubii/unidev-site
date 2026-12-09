import Image from "next/image";
import Link from "next/link";
import { LEGAL } from "@/lib/legal";

export function Footer({ categories, title, note }: { categories: { slug: string; name: string }[]; title: string; note: string }) {
  return (
    <footer className="mk-foot">
      <div className="mk-wrap">
        <div className="mk-foot-cta">
          <h2>{title}</h2>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link className="mk-btn mk-btn-lime mk-btn-lg" href="/#prompt">Start your app</Link>
          </div>
        </div>
        <div className="mk-foot-grid">
          <div className="mk-foot-brand">
            <span><Image src="/home/logo.png" alt="" width={56} height={56} />uniDev Studio</span>
            <p>{note}</p>
          </div>
          <nav aria-label="uniDev">
            <h3>uniDev</h3>
            <ul>
              <li><Link href="/#prompt">Studio</Link></li>
              <li><Link href="/#gallery">App designs</Link></li>
              <li><Link href="/#pricing">Pricing</Link></li>
              <li><Link href="/account">My account</Link></li>
            </ul>
          </nav>
          <nav aria-label="Help">
            <h3>Help</h3>
            <ul>
              <li><Link href="/account/downloads">Download again</Link></li>
              <li><Link href="/claude">Use with Claude</Link></li>
              <li><Link href="/account/support">Support center</Link></li>
              <li><a href={`mailto:${LEGAL.email}`}>Contact</a></li>
            </ul>
          </nav>
          <nav aria-label="Legal">
            <h3>Legal</h3>
            <ul>
              <li><Link href="/terms">Terms &amp; Conditions</Link></li>
              <li><Link href="/privacy">Privacy Policy</Link></li>
              <li><Link href="/license">License</Link></li>
              <li><Link href="/refunds">Refunds</Link></li>
            </ul>
          </nav>
        </div>
        <div className="mk-foot-base">
          <span>© 2026 unidev.online. All rights reserved.</span>
          <span>Payments are processed securely by Polar, our merchant of record.</span>
        </div>
      </div>
    </footer>
  );
}
