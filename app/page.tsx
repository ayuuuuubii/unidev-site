import Image from "next/image";
import {
  Code2,
  FileCode,
  Folder,
  FolderArchive,
  Infinity as InfinityIcon,
} from "lucide-react";
import { Story } from "@/components/Story";
import { Pricing } from "@/components/Pricing";
import { LEGAL } from "@/lib/legal";
import { PlatformLogos } from "@/components/PlatformLogos";
import { CustomRequest } from "@/components/CustomRequest";
import { BuyButton } from "@/components/Checkout";
import { automations, formatPrice, plans, templates } from "@/lib/catalog";

const FAQ = [
  {
    q: "What exactly do I get with a template?",
    a: "A ZIP with the full source: HTML, CSS, JavaScript, images and a setup guide. You can host it on any web host, edit every file, and you never pay a monthly platform fee.",
  },
  {
    q: "How is this different from Shopify or Wix?",
    a: "Those platforms rent you a store for a monthly fee and keep the code. With uniDev you buy the site once and own the files. If you'd rather stay on a platform, we can also build or automate on top of it.",
  },
  {
    q: "Who handles payment, tax and invoices?",
    a: "Paddle, our checkout partner, takes the payment, calculates sales tax or VAT for your country and emails you the invoice.",
  },
  {
    q: "What if nothing in the catalog fits?",
    a: "Describe your project in the form above. We reply within 2 working days with questions or a fixed quote, and you only pay once you accept it.",
  },
];

export default function Home() {
  const planAutomation = plans[2];

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="site-header">
        <div className="container header-inner">
          <a className="brand" href="#top" aria-label="uniDev home">
            <Image src="/unidev-logo.png" alt="uniDev" width={640} height={189} priority />
          </a>
          <nav className="header-nav" aria-label="Primary">
            <a href="#templates">Templates</a>
            <a href="#automations">Automations</a>
            <a href="#pricing">Pricing</a>
            <a href="#custom">Custom project</a>
          </nav>
          <a className="btn btn-primary btn-sm" href="#templates">
            Browse templates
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
              <p className="platforms-label">Instead of renting a store on</p>
              <PlatformLogos />
            </div>

            <figure className="zip-card" aria-label="Contents of a uniDev template ZIP">
              <div className="zip-head">
                <FolderArchive aria-hidden="true" />
                <span>store-template.zip</span>
                <em>4.2 MB</em>
              </div>
              <ul className="zip-tree" role="list">
                <li>
                  <Folder aria-hidden="true" />
                  pages/ <small>home, shop, product, cart, contact</small>
                </li>
                <li>
                  <Folder aria-hidden="true" />
                  assets/ <small>images, icons, fonts</small>
                </li>
                <li>
                  <FileCode aria-hidden="true" />
                  styles.css <small>colors and fonts in one place</small>
                </li>
                <li>
                  <FileCode aria-hidden="true" />
                  app.js <small>cart and filters</small>
                </li>
                <li>
                  <FileCode aria-hidden="true" />
                  README.md <small>step-by-step setup</small>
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
              <p className="lead">Each template is a complete, responsive website. Buy it, download the ZIP, add your brand.</p>
            </header>
            <ul className="tpl-grid" role="list">
              {templates.map((t) => (
                <li key={t.id} className="tpl-card">
                  <div className={`tpl-thumb tpl-${t.id.replace("tpl-", "")}`} aria-hidden="true">
                    <div className="tpl-bar">
                      <i />
                      <i />
                      <i />
                    </div>
                    <div className="tpl-body">
                      <span className="tb-hero" />
                      <span className="tb-a" />
                      <span className="tb-b" />
                      <span className="tb-c" />
                    </div>
                  </div>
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
                    <BuyButton priceId={t.priceId} label={`${t.name} template`} variant="secondary" className="btn-block">
                      Buy {t.name} template
                    </BuyButton>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Automations */}
        <section className="section" id="automations" aria-labelledby="auto-title">
          <div className="container auto-grid">
            <div>
              <p className="kicker">Automation systems</p>
              <h2 id="auto-title">Let the repetitive work run itself.</h2>
              <p className="lead">
                We connect your store, forms, inbox and spreadsheets so orders, leads and updates move on their own. You
                get alerts if anything fails.
              </p>
              <div className="auto-cta">
                <BuyButton priceId={planAutomation.priceId} label="Automation system">
                  Buy automation system · {formatPrice(planAutomation)}
                </BuyButton>
                <a className="btn btn-secondary" href="#custom">
                  Ask for a custom workflow
                </a>
              </div>
            </div>
            <ol className="auto-list" role="list">
              {automations.map((a) => (
                <li key={a.title}>
                  <h3>{a.title}</h3>
                  <p>{a.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <Pricing
          tiers={plans.map((p) => ({
            id: p.id,
            kind: p.kind,
            name: p.name,
            summary: p.summary,
            includes: p.includes,
            price: p.price,
            clientPrice: p.clientPrice ?? p.price,
            priceId: p.priceId,
            clientPriceId: p.clientPriceId,
          }))}
        />

        {/* Custom request */}
        <section className="section custom" id="custom" aria-labelledby="custom-title">
          <div className="blob blob-side" aria-hidden="true">
            <span className="b b1" />
            <span className="b b2" />
            <span className="b b3" />
            <span className="b b4" />
          </div>
          <div className="container custom-grid">
            <div>
              <p className="kicker">Custom project</p>
              <h2 id="custom-title">Tell us what you need. We build it.</h2>
              <p className="lead">
                Describe the website, app or automation in your own words. No technical terms needed.
              </p>
              <ol className="custom-steps" role="list">
                <li>
                  <b>You describe it</b> in a few sentences.
                </li>
                <li>
                  <b>We reply with a fixed quote</b> within 2 working days.
                </li>
                <li>
                  <b>You pay through Paddle</b> and we start building.
                </li>
              </ol>
            </div>
            <CustomRequest />
          </div>
        </section>

        {/* FAQ */}
        <section className="section" aria-labelledby="faq-title">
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
              <p>Pick a template, an app or an automation, and start from something finished.</p>
            </div>
            <div className="cta-actions">
              <a className="btn btn-primary" href="#templates">
                Browse templates
              </a>
              <a className="btn btn-secondary" href="#custom">
                Describe your project
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <Image src="/unidev-logo.png" alt="uniDev" width={640} height={189} className="footer-logo" />
          <p>
            © 2026 uniDev. Payments processed by Paddle.com, our merchant of record.
          </p>
          <nav aria-label="Footer">
            <a href="#templates">Templates</a>
            <a href="#pricing">Pricing</a>
            <a href="#custom">Custom project</a>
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
