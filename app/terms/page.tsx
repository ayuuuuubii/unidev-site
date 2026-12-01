import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Terms of service — uniDev" };

export default function Terms() {
  return (
    <LegalPage title="Terms of service">
      <p>
        These terms apply when you buy from or use {LEGAL.brand} ({LEGAL.site}), operated by {LEGAL.legalName}, based in {LEGAL.country}. By
        placing an order or sending a request you agree to them.
      </p>

      <h2>What we sell</h2>
      <ul>
        <li>Website templates, delivered as a downloadable ZIP with the full source files.</li>
        <li>Web apps and automation systems, set up for you according to the description on the page.</li>
        <li>Custom projects (websites, apps, automations) built to a written quote.</li>
      </ul>

      <h2>Payments and merchant of record</h2>
      <p>
        Our order process is run by Paddle.com, our merchant of record. Paddle takes payment, calculates and collects
        sales tax or VAT, sends your invoice and handles billing questions. Paddle&apos;s{" "}
        <a href="https://www.paddle.com/legal/checkout-buyer-terms">checkout buyer terms</a> apply to your purchase in
        addition to these terms. Prices are one-time unless stated otherwise.
      </p>

      <h2>Licenses</h2>
      <ul>
        <li>
          <b>Standard license:</b> you may use a purchased template, app or automation for your own business or
          projects, on as many of your own sites as you need.
        </li>
        <li>
          <b>Client license:</b> includes the right to deliver the finished product to a paying client as part of your
          own work.
        </li>
        <li>
          You may not resell, share or publish the original template files or source as a template, theme or product
          of your own, and you may not give them to people who haven&apos;t bought a license.
        </li>
        <li>You keep ownership of your own content, logos and data. We keep ownership of the underlying template code.</li>
      </ul>

      <h2>Delivery</h2>
      <p>
        Templates are delivered as a download link after payment. Web apps and automations are set up after you send us
        the details we ask for, usually within the time stated on the order. Delivery times depend on how quickly you
        provide what we need.
      </p>

      <h2>Custom projects</h2>
      <p>
        A custom project starts when you accept a written quote. The quote states the scope, price and timeline. Work
        outside that scope needs a new quote. We may decline a project we can&apos;t deliver well.
      </p>

      <h2>Acceptable use</h2>
      <p>
        Don&apos;t use what you buy for anything illegal, deceptive or harmful, or to infringe someone else&apos;s rights.
        We can stop support or cancel an order if these terms are broken.
      </p>

      <h2>No guarantees of results</h2>
      <p>
        Products are provided as described, without a promise of particular sales, traffic or business results. To the
        extent the law allows, we aren&apos;t liable for indirect or lost-profit losses, and our total liability for any
        order is limited to the amount you paid for it.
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
