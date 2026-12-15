import Link from "next/link";
import { safeHref, type Section } from "@/components/home/doc";
import { FlairButton } from "./FlairButton";
import { MagnetCta } from "./UHeader";
import { Shape } from "./Shape";

/**
 * Pricing and questions in the redesign's look. The words and prices come from the same home document the
 * editor publishes, so there is still one place to change a plan.
 */
export function UPricing({ s }: { s: Section }) {
  const p = (n: number, k: string) => s.props[`p${n}${k}`] ?? "";
  return (
    <section id="pricing" className="u-section u-price scroll-mt-20" aria-labelledby="u-price-title">
      <div className="u-wrap">
        <div className="u-price-head">
          <h2 id="u-price-title" className="u-h2 u-display">{s.props.title}</h2>
          <p className="u-lead">{s.props.sub}</p>
          <Shape shape="card" className="u-price-shape" />
        </div>
        <ul className="u-plans">
          {[1, 2, 3].map((n) => {
            const pop = n === 2;
            return (
              <li key={n} className={`u-plan${pop ? " u-plan-pop" : ""}`}>
                {pop && s.props.badge && <span className="u-plan-badge">{s.props.badge}</span>}
                <h3 className="u-plan-name">{p(n, "Name")}</h3>
                <p className="u-plan-price"><b className="u-display">{p(n, "Price")}</b><span>/mo</span></p>
                <p className="u-plan-billed">{p(n, "Billed")}</p>
                <p className="u-plan-blurb">{p(n, "Blurb")}</p>
                {n === 1 ? (
                  <FlairButton href={safeHref(p(n, "Href"))} variant="outline" burst={false} className="w-full">
                    {p(n, "Cta")}
                  </FlairButton>
                ) : (
                  // Pro and Max use the header's "Get started" button.
                  <MagnetCta href={safeHref(p(n, "Href"))} className={`u-plan-cta${pop ? " u-plan-cta-onink" : ""}`}>{p(n, "Cta")}</MagnetCta>
                )}
                <ul className="u-plan-feats">
                  {p(n, "Features").split("\n").filter(Boolean).map((f, i) => <li key={i}>{f}</li>)}
                </ul>
              </li>
            );
          })}
        </ul>
        {s.props.note && <p className="u-price-note">{s.props.note}</p>}
      </div>
    </section>
  );
}

export function UFaq({ s }: { s: Section }) {
  const qa = [1, 2, 3, 4, 5].filter((n) => s.props[`q${n}`]);
  return (
    <section className="u-section u-faq" aria-labelledby="u-faq-title">
      <div className="u-wrap u-faq-grid">
        <div>
          <h2 id="u-faq-title" className="u-h2 u-display u-faq-title">{s.props.title}</h2>
          <p className="u-lead">{s.props.sub}</p>
          <div className="u-faq-ask">
            <b>{s.props.ask}</b>
            <span>{s.props.askSub}</span>
            <Link href={safeHref(s.props.askHref)} className="u-link">{s.props.askBtn} →</Link>
          </div>
        </div>
        <div className="u-faq-list">
          {qa.map((n) => (
            <details key={n} className="u-faq-item">
              <summary>{s.props[`q${n}`]}</summary>
              <p>{s.props[`a${n}`]}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
