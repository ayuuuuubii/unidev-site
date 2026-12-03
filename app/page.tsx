import { PhoneStage } from "@/components/PhoneStage";
import Image from "next/image";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { WorkbenchHero } from "@/components/WorkbenchHero";
import { StudioMotion } from "@/components/StudioMotion";
import { BuyButton } from "@/components/Checkout";
import { DELIVERY_TEXT, MERCHANT } from "@/lib/legal";
import { APP_PRICE, appProducts, formatPrice, templates } from "@/lib/catalog";
import "./studio.css";
import "./ribbon.css";
import "./workbench.css";

const FAQ = [
  {
    q: "Can I buy the app designs?",
    a: `Yes. One app design is $${APP_PRICE}. Fennec, M Snack and Wayfare come as buy two, get the third free, so those three cost $${APP_PRICE * 2}. You get a ZIP with the code of every screen and sheet for iOS and Android, a README and the license, emailed after checkout.`,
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

      <SiteHeader over />

      <main id="main">
        <WorkbenchHero />

        <section className="apps" id="apps" aria-label="App designs">
          <div className="apps-bg" aria-hidden="true" />
          <PhoneStage prices={Object.fromEntries(Object.entries(appProducts).map(([k, v]) => [k, v.priceId]))} />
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

      <SiteFooter />
    </div>
  );
}
