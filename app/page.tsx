import { PhoneStage } from "@/components/PhoneStage";
import { Pricing } from "@/components/Pricing";
import { HowItWorks } from "@/components/HowItWorks";
import Image from "next/image";
import { RibbonU } from "@/components/RibbonU";
import { StudioMotion } from "@/components/StudioMotion";
import { BuyButton } from "@/components/Checkout";
import { DELIVERY_TEXT, LEGAL, MERCHANT } from "@/lib/legal";
import { APP_PRICE, appOffers, appProducts, bundles, formatPrice, templates } from "@/lib/catalog";
import "./studio.css";
import "./ribbon.css";
import "./howto.css";

const FAQ = [
  {
    q: "Can I buy the app designs?",
    a: `Yes. One app design is $${APP_PRICE}. Buy two and the third is free, so all three cost $${APP_PRICE * 2}. You get a ZIP with the code of every screen and sheet for iOS and Android, a README and the license, emailed after checkout.`,
  },
  {
    q: "What do I get with the templates bundle?",
    a: "All the website templates as ZIP files for $150, plus every new template we release in the year after you buy.",
  },
  {
    q: "Is there a Figma file?",
    a: "Not yet. The download is the code of every screen, with every colour, size and spacing value in it. Write to us if you need a Figma file and we tell you when it is ready.",
  },
  {
    q: "What do I get with a website template?",
    a: "A ZIP file with the complete website: HTML, CSS and JavaScript files, a setup guide and the license. Upload it to any web host and edit every file. There is no monthly fee.",
  },
  {
    q: "Can I try a template before I buy?",
    a: "Yes. Every template has a live demo you can open and click through. The ZIP contains exactly the same files.",
  },
  {
    q: "How do I receive my files?",
    a: `${DELIVERY_TEXT} ${MERCHANT.instant ? "Lost them? Write to us and we resend them." : `${MERCHANT.name} emails your receipt right away.`}`,
  },
  {
    q: "Can I use a template for my clients?",
    a: "The standard license covers your own business and projects. For paid client work, choose the bundle with client license.",
  },
  {
    q: "Who handles payment, tax and invoices?",
    a: `${MERCHANT.name}, our merchant of record, takes the payment, works out sales tax or VAT for your country and emails you the invoice.`,
  },
];

export default function Home() {

  return (
    <div className="studio" id="top">
      <StudioMotion />
      <a className="skip" href="#main">
        Skip to content
      </a>

      <header className="nav">
        <div className="wrap nav-in">
          <a className="mark" href="#top" aria-label="uniDev home">
            <Image src="/unidev-logo.png" alt="uniDev" width={640} height={189} priority />
          </a>
          <nav aria-label="Primary">
            <a href="#apps">App designs</a>
            <a href="#templates">Website templates</a>
            <a href="#how">How it works</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">Questions</a>
          </nav>
          <a className="b b-ink b-sm" href="#apps">
            See the apps
          </a>
        </div>
      </header>

      <main id="main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="wrap hero-in">
            <div className="hero-copy">
              <ul className="ud-chips" aria-label="What is on this page">
                <li className="ud-chip"><span className="ud-dot" aria-hidden="true" />3 app designs live</li>
                <li className="ud-chip">iOS and Android</li>
                <li className="ud-chip">3 website templates</li>
              </ul>
              <h1 id="hero-title">
                <span className="ln"><span>Finished</span></span>
                <span className="ln"><span>app designs</span></span>
                <span className="ln"><span>you can tap.</span></span>
              </h1>
              <p className="hero-lead">
                Banking, food delivery and flight booking, each drawn for iOS and Android. Open any of them and tap
                through every screen before you ask about it.
              </p>
              <div className="hero-actions">
                <a className="b b-ink" href="#apps">
                  See the app designs
                </a>
                <a className="b b-line" href="#templates">
                  Website templates
                </a>
              </div>
            </div>
            <div className="hero-art" aria-hidden="true">
              <RibbonU />
              <div className="hero-phone">
                <iframe src="/apps/flight/index.html?embed=1" title="" tabIndex={-1} loading="eager" />
              </div>
            </div>
          </div>
        </section>

        <section className="apps" id="apps" aria-label="App designs">
          <div className="apps-bg" aria-hidden="true" />
          <PhoneStage prices={{ bank: appProducts.bank.priceId, food: appProducts.food.priceId, flight: appProducts.flight.priceId }} />
        </section>

        <section className="tpls" id="templates" aria-labelledby="tpl-title">
          <div className="wrap">
            <div className="head">
              <h2 id="tpl-title">Website templates you can buy today</h2>
              <p>Finished websites delivered as a ZIP: plain HTML, CSS and JavaScript with a light and a dark theme. Open the live demo first, it is the same code you download.</p>
            </div>
            <ul className="rows" role="list">
              {templates.map((t) => (
                <li key={t.id} className="row">
                  <a className="shot" href={`/demos/${t.demo}/index.html`} target="_blank" rel="noopener" aria-label={`Open the ${t.name} live demo`}>
                    <span className="shot-frame">
                      {/* A real screenshot of the demo: three live sites here made the page heavy to scroll. */}
                      <Image src={`/shots/${t.demo}-light-desktop.webp`} alt={`${t.name} template home page`} width={1600} height={1000} sizes="(max-width: 860px) 100vw, 384px" />
                    </span>
                  </a>
                  <div className="row-txt">
                    <h3>{t.name}</h3>
                    <p>{t.summary}</p>
                    <ul role="list">
                      {t.includes.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="row-buy">
                    <strong>{formatPrice(t)}</strong>
                    <BuyButton priceId={t.priceId} label={`${t.name} template`} variant="primary" className="b b-ink">
                      Buy {t.name}
                    </BuyButton>
                    <a className="b b-line" href={`/demos/${t.demo}/index.html`} target="_blank" rel="noopener">
                      Live demo
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <HowItWorks />

        <Pricing
          groups={[
            {
              id: "apps",
              label: "App designs",
              tag: "3rd free",
              tiers: appOffers.map((o) => ({
                ...o,
                flag: o.featured ? "Buy 2, get the 3rd free" : undefined,
                action: o.id === "app-single" ? ("apps" as const) : ("buy" as const),
              })),
            },
            {
              id: "templates",
              label: "Website templates",
              tiers: [
                {
                  id: "single",
                  name: "Single template",
                  summary: "One finished website. Download the ZIP and host it anywhere.",
                  includes: ["Complete source code as a ZIP", "No monthly platform fee", "Light and dark themes", "Setup guide included"],
                  price: Math.min(...templates.map((t) => t.price)),
                  prefix: "From ",
                  action: "templates" as const,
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
              ],
            },
          ]}
        />

        <section className="faq-s" id="faq" aria-labelledby="faq-title">
          <div className="wrap faq-in">
            <h2 id="faq-title">Questions</h2>
            <div className="faq-list">
              {FAQ.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="foot-sky" aria-hidden="true" />
        <p className="foot-word" aria-hidden="true">uniDev</p>
        <div className="foot-fog" aria-hidden="true" />
        <div className="wrap foot-in">
          <div className="foot-brand">
            <a className="mark" href="#top" aria-label="uniDev home">
              <Image src="/unidev-logo.png" alt="uniDev" width={640} height={189} />
            </a>
            <h2>Apps and websites, finished</h2>
            <p>Mobile app designs you can tap through, and website templates you can buy, download and put online today.</p>
            <a className="b b-ink b-sm" href="#apps">
              See the app designs
            </a>
            <ul className="ud-chips" aria-label="uniDev at a glance">
              <li className="ud-chip"><span className="ud-dot" aria-hidden="true" />3 apps live</li>
              <li className="ud-chip">Pay once</li>
              <li className="ud-chip">Checkout by {MERCHANT.name}</li>
            </ul>
          </div>
          <nav className="foot-col" aria-label="Shop">
            <h3>Shop</h3>
            <ul>
              <li><a href="#apps">App designs</a></li>
              <li><a href="#templates">Website templates</a></li>
              <li><a href="#pricing">Pricing</a></li>
              <li><a href="#faq">Questions</a></li>
            </ul>
          </nav>
          <nav className="foot-col" aria-label="Demos">
            <h3>Demos</h3>
            <ul>
              <li><a href="/apps/bank/index.html" target="_blank" rel="noopener">Fennec</a></li>
              <li><a href="/apps/food/index.html" target="_blank" rel="noopener">M Snack</a></li>
              <li><a href="/apps/flight/index.html" target="_blank" rel="noopener">Wayfare</a></li>
            </ul>
          </nav>
          <nav className="foot-col" aria-label="Help">
            <h3>Help</h3>
            <ul>
              <li><a href={`mailto:${LEGAL.email}`}>Contact</a></li>
              <li><a href="/refunds">Refunds</a></li>
              <li><a href="/terms">Terms</a></li>
              <li><a href="/privacy">Privacy</a></li>
            </ul>
          </nav>
          <p className="foot-copy">© 2026 uniDev. Payments processed by {MERCHANT.legal}, our merchant of record.</p>
        </div>
      </footer>
    </div>
  );
}
