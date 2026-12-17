import type { Metadata } from "next";
import { AgentStack } from "@/components/market/AgentIcons";
import { WaitlistForm } from "./WaitlistForm";
import { startPro } from "./actions";
import { proConfigured } from "@/lib/pro";
import "./pro.css";

export const metadata: Metadata = {
  title: "uniDev Pro: mobile app design for your AI agent",
  description:
    "Give Claude Code or Cursor a real mobile design system, a new app kit every month, and turn your website into an iPhone and Android app design.",
};

const SHOTS = [
  { src: "/previews/fennec-banking-app/1.webp", alt: "Fennec banking app home screen" },
  { src: "/previews/m-snack-food-delivery-app/1.webp", alt: "M Snack food delivery app menu screen" },
  { src: "/previews/wayfare-flight-booking-app/1.webp", alt: "Wayfare flight booking app search screen" },
];

const FAQ = [
  {
    q: "Do I need my own AI?",
    a: "For the agent part, yes: Pro plugs into the agent you already pay for (Claude Code, Cursor, Codex and others), so you don't pay twice for tokens. Website → app runs on uniDev, inside your plan's monthly limit.",
  },
  {
    q: "What do I get from website → app?",
    a: "Six screens for iPhone and Android in your brand: your colours, logo, products and pages. You can edit them in Studio, export them to Figma, or download the React Native code.",
  },
  {
    q: "I don't have a website. Is Pro still for me?",
    a: "Yes. Start from an idea in Studio, or from one of our app kits, and let your agent build on it.",
  },
  {
    q: "When does it open, and what does it cost?",
    a: "We open to the waitlist first. Founding members get the first year at the founding price below; nothing is charged until you choose to subscribe.",
  },
];

/** uniDev Pro landing page with the waitlist (owner decision 2026-12-16: validate the subscription first). */
export default function ProPage() {
  const open = proConfigured();
  return (
    <div className="pro">
      <section className="mk-wrap pro-hero" aria-labelledby="pro-title">
        <div className="pro-hero-copy">
          <p className="pro-eyebrow">uniDev Pro · early access</p>
          <h1 id="pro-title" className="pro-h1">Mobile apps your AI agent designs like a studio.</h1>
          <p className="pro-lead">
            Pro gives Claude Code, Cursor and the agent you already use a real mobile design system: screens, components,
            Skills and a new app kit every month. Have a website? We turn it into an iPhone and Android app design.
          </p>
          {open ? (
            <div className="pro-ctas">
              <form action={startPro}><input type="hidden" name="plan" value="yearly" /><button className="mk-btn mk-btn-lime" type="submit">Get Pro yearly</button></form>
              <a className="mk-btn mk-btn-line" href="#plans">See the plans</a>
            </div>
          ) : (
            <WaitlistForm from="hero" />
          )}
        </div>
        <div className="pro-phones" aria-hidden="true">
          {SHOTS.map((s, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- static preview, sized by CSS
            <img key={s.src} src={s.src} alt="" className={`pro-phone pro-phone-${i}`} loading={i ? "lazy" : "eager"} />
          ))}
        </div>
      </section>

      <section className="mk-wrap pro-two" aria-labelledby="pro-two-title">
        <h2 id="pro-two-title" className="mk-h2">One plan, two ways to get an app that looks designed.</h2>
        <div className="pro-cards">
          <article className="pro-card">
            <AgentStack className="pro-card-agents" />
            <h3>Your agent, our design system</h3>
            <p>Connect uniDev to your agent once. It reads what each task needs and builds UI that doesn&apos;t look AI-made.</p>
            <ul>
              <li>The full mobile library: screens, React Native components, icons and fonts</li>
              <li>uniDev Skills: Mobile App Designer, UX Flow, Design System, Quality Audit, React Native</li>
              <li>A new complete app kit every month</li>
              <li>100 Studio designs a month, unlimited with your own agent</li>
            </ul>
          </article>
          <article className="pro-card pro-card-ink">
            <p className="pro-url" aria-hidden="true"><span>https://</span>yourshop.com <b>→ App</b></p>
            <h3>Your website, now an app</h3>
            <p>Paste your link. uniDev reads your brand and content and designs the app your customers would expect.</p>
            <ul>
              <li>Colours, logo, fonts and tone taken from your site</li>
              <li>Your real products, menu, services or posts on the screens</li>
              <li>Six screens for iPhone and Android, editable in Studio</li>
              <li>Figma export and React Native code to hand to your developer</li>
            </ul>
          </article>
        </div>
      </section>

      <section className="mk-wrap pro-steps" aria-labelledby="pro-steps-title">
        <h2 id="pro-steps-title" className="mk-h2">Website → app in three steps</h2>
        <ol>
          <li><b>Paste your link</b><span>Any public site: a shop, a restaurant, a salon, a SaaS.</span></li>
          <li><b>We read it</b><span>Brand, pages and content, turned into an app plan you can change.</span></li>
          <li><b>Get the design</b><span>Six screens in Studio. Edit by chat, export to Figma, or download the code.</span></li>
        </ol>
      </section>

      <section className="mk-wrap pro-price" id="plans" aria-labelledby="pro-price-title">
        <h2 id="pro-price-title" className="mk-h2">Founding price</h2>
        <p className="pro-lead">{open ? "Founding price for the first members. Cancel any time." : "For people on the waitlist when Pro opens. Cancel any time."}</p>
        <div className="pro-plans">
          <div className="pro-plan">
            <h3>Monthly</h3>
            <p className="pro-amount"><b>$19</b><span>/month</span></p>
            <p>Everything in Pro, with monthly website → app credits.</p>
            {open && <form action={startPro}><input type="hidden" name="plan" value="monthly" /><button className="mk-btn mk-btn-line" type="submit">Get Pro monthly</button></form>}
          </div>
          <div className="pro-plan pro-plan-pop">
            <span className="pro-badge">Founding offer</span>
            <h3>Yearly</h3>
            <p className="pro-amount"><s>$149</s> <b>$99</b><span>/first year</span></p>
            <p>The same plan, paid once a year. The founding price is kept for the first year.</p>
            {open && <form action={startPro}><input type="hidden" name="plan" value="yearly" /><button className="mk-btn mk-btn-lime" type="submit">Get Pro yearly</button></form>}
          </div>
        </div>
      </section>

      <section className="mk-wrap pro-faq" aria-labelledby="pro-faq-title">
        <h2 id="pro-faq-title" className="mk-h2">Questions</h2>
        {FAQ.map((f) => (
          <details key={f.q} className="pro-q">
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </section>

      <section className="mk-wrap pro-join" id="join" aria-labelledby="pro-join-title">
        <h2 id="pro-join-title" className="mk-h2">Get in first</h2>
        <p className="pro-lead">Add your website and we&apos;ll design your app among the first.</p>
        <WaitlistForm from="bottom" withPlan cta="Save my founding price" />
      </section>
    </div>
  );
}
