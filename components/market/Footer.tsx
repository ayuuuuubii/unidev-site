import Image from "next/image";
import Link from "next/link";
import { LEGAL } from "@/lib/legal";

export function Footer({ categories }: { categories: { slug: string; name: string }[] }) {
  return (
    <footer className="mk-foot">
      <div className="mk-wrap">
        <div className="mk-foot-cta">
          <h2>Start with something finished.</h2>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link className="mk-btn mk-btn-lime mk-btn-lg" href="/templates">Explore templates</Link>
            <Link className="mk-btn mk-btn-white mk-btn-lg" href="/freebies">Explore freebies</Link>
          </div>
        </div>
        <div className="mk-foot-grid">
          <div className="mk-foot-brand">
            <Image src="/unidev-logo-light.png" alt="unidev.online" width={640} height={189} />
            <p>Website templates, dashboards and mobile app designs for creators, developers and businesses. Pay once, download any time from your account.</p>
          </div>
          <nav aria-label="Categories">
            <h3>Categories</h3>
            <ul>
              {categories.map((c) => (
                <li key={c.slug}><Link href={`/category/${c.slug}`}>{c.name}</Link></li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Shop">
            <h3>Shop</h3>
            <ul>
              <li><Link href="/templates">All templates</Link></li>
              <li><Link href="/freebies">Free templates</Link></li>
              <li><Link href="/cart">Cart</Link></li>
              <li><Link href="/account">My account</Link></li>
            </ul>
          </nav>
          <nav aria-label="Help">
            <h3>Help</h3>
            <ul>
              <li><Link href="/account/downloads">Download again</Link></li>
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
