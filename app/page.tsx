import Image from "next/image";
import { ArrowDown, ArrowRight, Code2, ExternalLink, FileCode, FileText, FolderArchive, Infinity as InfinityIcon } from "lucide-react";
import { Story } from "@/components/Story";
import { Pricing } from "@/components/Pricing";
import { PlatformLogos } from "@/components/PlatformLogos";
import { BuyButton } from "@/components/Checkout";
import { LEGAL } from "@/lib/legal";
import { bundles, formatPrice, templates } from "@/lib/catalog";

const FAQ = [
  {
    q: "What exactly do I get with a template?",
    a: "A ZIP file with the complete website: HTML, CSS and JavaScript files, a setup guide and the license. Upload it to any web host, edit every file, and you never pay a monthly platform fee.",
  },
  {
    q: "How is this different from Shopify or Wix?",
    a: "Those platforms rent you a site for a monthly fee and keep the code. With uniDev you buy the template once and own the files.",
  },
  {
    q: "Can I try a template before I buy?",
    a: "Yes. Every template has a live demo you can open and click through. The ZIP contains exactly the same files.",
  },
  {
    q: "How do I receive my files?",
    a: "After checkout we email a download link to the address you used, usually within a few hours and always within 24 hours. Paddle also emails your receipt right away.",
  },
  {
    q: "Can I use a template for my clients?",
    a: "The standard license covers your own business and projects. To use templates in paid client work, choose the bundle with client license.",
  },
  {
    q: "Who handles payment, tax and invoices?",
    a: "Paddle, our merchant of record, takes the payment, works out sales tax or VAT for your country and emails you the invoice.",
  },
];

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="site-header">
        <div className="container header-inner">
          <a className="brand" href="#top" aria-label="uniDev home">
            <Image className="logo-dark" src="/unidev-logo.png" alt="uniDev" width={640} height={189} priority />
            <Image className="logo-light" src="/unidev-logo-light.png" alt="" width={640} height={189} priority />
          </a>
          <nav className="header-nav" aria-label="Primary">
            <a href="#templates">Templates</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
          </nav>
          <a className="btn btn-primary btn-sm" href="#templates">
            Browse templates
            <ArrowDown className="i-down" aria-hidden="true" />
          </a>
        </div>
      </header>

      <main id="main">
        <Story />

        {/* Own it instead of renting it */}
        <section className="section own" aria-labelledby="own-title">
          <div className="container own-grid">
            <div>
              <p className="kicker">Own your site</p>
              <h2 id="own-title">Get the whole website as a ZIP. No monthly platform fee.</h2>
              <p className="lead">
                Store builders rent you a site by the month. A uniDev template is a finished website you download once,
                host where you like and change however you want.
              </p>
              <p className="platforms-label">Instead of renting a site on</p>
              <PlatformLogos />
            </div>

            <figure className="zip-card" aria-label="Contents of a uniDev template ZIP">
              <div className="zip-head">
                <FolderArchive aria-hidden="true" />
                <span>portfolio-template.zip</span>
                <em>&lt; 1 MB</em>
              </div>
              <ul className="zip-tree" role="list">
                <li>
                  <FileCode aria-hidden="true" />
                  index.html <small>the whole page, ready to open</small>
                </li>
                <li>
                  <FileCode aria-hidden="true" />
                  styles.css <small>colors and fonts in one place</small>
                </li>
                <li>
                  <FileCode aria-hidden="true" />
                  script.js <small>theme switch and menu</small>
                </li>
                <li>
                  <FileText aria-hidden="true" />
                  README.md <small>step-by-step setup</small>
                </li>
                <li>
                  <FileText aria-hidden="true" />
                  LICENSE.txt <small>what you may do with it</small>
                </li>
              </ul>
              <figcaption className="zip-foot">
                <span>
                  <InfinityIcon aria-hidden="true" /> Yours forever
                </span>
                <span>
                  <Code2 aria-hidden="true" /> Every file editable
                </span>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* Template catalog */}
        <section className="section section-alt" id="templates" aria-labelledby="templates-title">
          <div className="container">
            <header className="section-head">
              <p className="kicker">Website templates</p>
              <h2 id="templates-title">Pick a finished site and make it yours.</h2>
              <p className="lead">
                Each template is a complete, responsive website with a light and a dark theme. Open the live demo, then
                buy it and download the ZIP.
              </p>
            </header>
            <ul className="tpl-grid" role="list">
              {templates.map((t) => (
                <li key={t.id} className="tpl-card">
                  <a className={`tpl-thumb tpl-${t.id.replace("tpl-", "")}`} href={`/demos/${t.demo}/index.html`} target="_blank" rel="noopener" aria-label={`Open the ${t.name} live demo`}>
                    <div className="tpl-bar">
                      <i />
                      <i />
                      <i />
                    </div>
                    {/* The real template, scaled down: what you see is what you download */}
                    <div className="tpl-live">
                      <iframe
                        src={`/demos/${t.demo}/index.html`}
                        title={`${t.name} template preview`}
                        loading="lazy"
                        tabIndex={-1}
                        aria-hidden="true"
                      />
                    </div>
                  </a>
                  <div className="tpl-info">
                    <div className="tpl-title">
                      <h3>{t.name}</h3>
                      <span className="tpl-price">{formatPrice(t)}</span>
                    </div>
                    <p>{t.summary}</p>
                    <ul className="tpl-tags" role="list">
                      {t.includes.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                    <div className="tpl-actions">
                      <BuyButton priceId={t.priceId} label={`${t.name} template`} variant="primary" className="btn-block">
                        Buy for {formatPrice(t)}
                        <ArrowRight className="i-right" aria-hidden="true" />
                      </BuyButton>
                      <a className="btn btn-secondary btn-block" href={`/demos/${t.demo}/index.html`} target="_blank" rel="noopener">
                        Live demo <ExternalLink className="i-out" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <Pricing
          tiers={[
            {
              id: "single",
              name: "Single template",
              summary: "One finished website. Download the ZIP and host it anywhere.",
              includes: ["Complete source code as a ZIP", "No monthly platform fee", "Light and dark themes", "Setup guide included"],
              price: Math.min(...templates.map((t) => t.price)),
              prefix: "From ",
              action: "templates",
            },
            ...bundles.map((b) => ({
              id: b.id,
              name: b.name,
              summary: b.summary,
              includes: b.includes,
              price: b.price,
              priceId: b.priceId,
              featured: b.featured,
              action: "buy" as const,
            })),
          ]}
        />

        {/* FAQ */}
        <section className="section" id="faq" aria-labelledby="faq-title">
          <div className="container faq-grid">
            <h2 id="faq-title">Questions</h2>
            <div className="faq">
              {FAQ.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="cta" aria-labelledby="cta-title">
          <div className="blob blob-cta" aria-hidden="true">
            <span className="b b1" />
            <span className="b b2" />
            <span className="b b3" />
            <span className="b b4" />
          </div>
          <div className="container cta-inner">
            <div>
              <h2 id="cta-title">Your next launch is already built.</h2>
              <p>Open a live demo, pick the template you like and start from something finished.</p>
            </div>
            <div className="cta-actions">
              <a className="btn btn-primary" href="#templates">
                Browse templates
                <ArrowDown className="i-down" aria-hidden="true" />
              </a>
              <a className="btn btn-secondary" href="#pricing">
                See pricing
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <Image src="/unidev-logo.png" alt="uniDev" width={640} height={189} className="footer-logo logo-dark" />
          <Image src="/unidev-logo-light.png" alt="" width={640} height={189} className="footer-logo logo-light" />
          <p>© 2026 uniDev. Payments processed by Paddle.com, our merchant of record.</p>
          <nav aria-label="Footer">
            <a href="#templates">Templates</a>
            <a href="#pricing">Pricing</a>
            <a href={`mailto:${LEGAL.email}`}>Contact</a>
            <a href="/terms">Terms</a>
            <a href="/privacy">Privacy</a>
            <a href="/refunds">Refunds</a>
          </nav>
        </div>
      </footer>
    </>
  );
}
