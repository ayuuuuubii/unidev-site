import Image from "next/image";
import Link from "next/link";
import "@/app/legal.css";
import { LEGAL, MERCHANT } from "@/lib/legal";

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Link className="brand" href="/" aria-label="uniDev home">
            <Image className="logo-dark" src="/unidev-logo.png" alt="uniDev" width={640} height={189} priority />
            <Image className="logo-light" src="/unidev-logo-light.png" alt="" width={640} height={189} priority />
          </Link>
          <Link className="btn btn-secondary btn-sm" href="/">
            Back to site
          </Link>
        </div>
      </header>
      <main className="legal">
        <div className="container legal-inner">
          <h1>{title}</h1>
          <p className="legal-updated">Last updated {LEGAL.updated}</p>
          {children}
        </div>
      </main>
      <footer className="site-footer">
        <div className="container footer-inner">
          <p>© 2026 {LEGAL.brand}. Payments processed by {MERCHANT.legal}, our merchant of record.</p>
          <nav aria-label="Footer">
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/refunds">Refunds</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
