import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Terms of service — uniDev" };

export default function Terms() {
  return (
    <LegalPage title="Terms of service">
      <p>
        These terms apply when you buy from {LEGAL.brand} ({LEGAL.site}), operated by {LEGAL.legalName}, based in{" "}
        {LEGAL.country}. By placing an order you agree to them.
      </p>

      <h2>What we sell</h2>
      <p>
        We sell ready-made website templates. Each template is a finished website made of HTML, CSS and JavaScript files,
        delivered as a downloadable ZIP together with a setup guide and a license file. We don&apos;t sell services, and
        we don&apos;t build or host sites for customers.
      </p>

      <h2>Payments and merchant of record</h2>
      <p>
        Our order process is run by Paddle.com, our merchant of record. Paddle takes payment, calculates and collects
        sales tax or VAT, sends your invoice and handles billing questions. Paddle&apos;s{" "}
        <a href="https://www.paddle.com/legal/checkout-buyer-terms">checkout buyer terms</a> apply to your purchase in
        addition to these terms. All prices are one-time payments in US dollars, plus tax where it applies.
      </p>

      <h2>Delivery</h2>
      <p>
        After payment we email a download link for your ZIP to the address you used at checkout. This usually happens
        within a few hours and always within 24 hours. Paddle emails your receipt immediately. If you haven&apos;t received
        your files after 24 hours, contact us and we will resend them.
      </p>

      <h2>License</h2>
      <ul>
        <li>
          <b>Standard license (single template and bundle):</b> you may use the purchased templates for your own business
          and projects, on as many of your own sites as you need, and modify them freely.
        </li>
        <li>
          <b>Client license (bundle with client license):</b> in addition, you may use the templates in paid work for
          your clients, on as many client sites as you need.
        </li>
        <li>
          You may not resell, share, sublicense or publish the original template files, or a lightly modified copy, as a
          template, theme or product of your own, and you may not give them to people who haven&apos;t bought a license.
        </li>
        <li>You keep ownership of your own content. We keep ownership of the template code and designs.</li>
      </ul>

      <h2>Updates</h2>
      <p>
        The all templates bundle includes templates we add to the catalog later. Download links for new templates are
        sent to the email used for the purchase.
      </p>

      <h2>No guarantees of results</h2>
      <p>
        Templates are provided as described and demonstrated on the live demo pages, without a promise of particular
        sales, traffic or business results. To the extent the law allows, we aren&apos;t liable for indirect or
        lost-profit losses, and our total liability for any order is limited to the amount you paid for it.
      </p>

      <h2>Changes</h2>
      <p>
        We may update these terms. The version on this page applies to orders placed after the date at the top. Rules
        that can&apos;t be changed by contract in your country, such as consumer protection rights, still apply.
      </p>

      <h2>Governing law</h2>
      <p>
        These terms are governed by the laws of {LEGAL.country}. Disputes go to the competent courts of {LEGAL.country},
        unless consumer protection law where you live gives you the right to use your local courts.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms: <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>. See also our{" "}
        <a href="/privacy">privacy policy</a> and <a href="/refunds">refund policy</a>.
      </p>
    </LegalPage>
  );
}
