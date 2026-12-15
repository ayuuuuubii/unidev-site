import Link from "next/link";
import { safeHref, type Section } from "@/components/home/doc";
import { FlairButton } from "./FlairButton";
import { MagnetCta } from "./UHeader";
import { Shape } from "./Shape";
import { ek } from "../home/edit";

/**
 * Pricing and questions in the redesign's look. The words and prices come from the same home document the
 * editor publishes, so there is still one place to change a plan.
 */
export function UPricing({ s }: { s: Section }) {
  const p = (n: number, k: string) => s.props[`p${n}${k}`] ?? "";
  return (
    <section id="pricing" className="u-section u-price scroll-mt-20" aria-labelledby="u-price-title" {...ek(s)}>
      <div className="u-wrap">
        <div className="u-price-head">
          <h2 id="u-price-title" className="u-h2 u-display" {...ek(s, "title", "text")}>{s.props.title}</h2>
          <p className="u-lead" {...ek(s, "sub", "text")}>{s.props.sub}</p>
          <Shape shape="card" className="u-price-shape" />
        </div>
        <ul className="u-plans">
          {[1, 2, 3].map((n) => {
            const pop = n === 2;
            return (
              <li key={n} className={`u-plan${pop ? " u-plan-pop" : ""}`}>
                {pop && s.props.badge && <span className="u-plan-badge" {...ek(s, "badge", "text")}>{s.props.badge}</span>}
                <h3 className="u-plan-name" {...ek(s, `p${n}Name`, "text")}>{p(n, "Name")}</h3>
                <p className="u-plan-price"><b className="u-display" {...ek(s, `p${n}Price`, "text")}>{p(n, "Price")}</b><span>/mo</span></p>
                <p className="u-plan-billed" {...ek(s, `p${n}Billed`, "text")}>{p(n, "Billed")}</p>
                <p className="u-plan-blurb" {...ek(s, `p${n}Blurb`, "text")}>{p(n, "Blurb")}</p>
                {n === 1 ? (
                  <FlairButton href={safeHref(p(n, "Href"))} variant="outline" burst={false} className="w-full">
                    {p(n, "Cta")}
                  </FlairButton>
                ) : (
                  // Pro and Max use the header's "Get started" button.
                  <MagnetCta href={safeHref(p(n, "Href"))} className={`u-plan-cta${pop ? " u-plan-cta-onink" : ""}`}>{p(n, "Cta")}</MagnetCta>
                )}
                <ul className="u-plan-feats" {...ek(s, `p${n}Features`, "text")}>
                  {p(n, "Features").split("\n").filter(Boolean).map((f, i) => <li key={i}>{f}</li>)}
                </ul>
              </li>
            );
          })}
        </ul>
        {s.props.note && <p className="u-price-note" {...ek(s, "note", "text")}>{s.props.note}</p>}
      </div>
    </section>
  );
}

export function UFaq({ s }: { s: Section }) {
  const qa = [1, 2, 3, 4, 5].filter((n) => s.props[`q${n}`]);
  return (
    <section className="u-section u-faq" aria-labelledby="u-faq-title" {...ek(s)}>
      <div className="u-wrap u-faq-grid">
        <div>
          <h2 id="u-faq-title" className="u-h2 u-display u-faq-title" {...ek(s, "title", "text")}>{s.props.title}</h2>
          <p className="u-lead" {...ek(s, "sub", "text")}>{s.props.sub}</p>
          <div className="u-faq-ask">
            <b {...ek(s, "ask", "text")}>{s.props.ask}</b>
            <span {...ek(s, "askSub", "text")}>{s.props.askSub}</span>
            <Link href={safeHref(s.props.askHref)} className="u-link">{s.props.askBtn} →</Link>
          </div>
        </div>
        <div className="u-faq-list">
          {qa.map((n) => (
            <details key={n} className="u-faq-item">
              <summary {...ek(s, `q${n}`, "text")}>{s.props[`q${n}`]}</summary>
              <p {...ek(s, `a${n}`, "text")}>{s.props[`a${n}`]}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
