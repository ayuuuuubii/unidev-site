import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { LEGAL, MERCHANT } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacy policy — uniDev" };

export default function Privacy() {
  return (
    <LegalPage title="Privacy policy">
      <p>
        This explains what personal information {LEGAL.brand} ({LEGAL.legalName}, {LEGAL.country}) collects through{" "}
        {LEGAL.site}, why, and what your choices are.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <b>Purchases:</b> payments are handled by {MERCHANT.legal}, our merchant of record. {MERCHANT.name} collects your payment
          details, billing country and tax information and shares with us what we need to deliver your order (such as
          your name, email address and what you bought). We never see your full card number.
        </li>
        <li>
          <b>Messages:</b> anything you send us by email, such as a support question.
        </li>
        <li>
          <b>Technical data:</b> our hosting provider keeps standard server logs (IP address, browser, pages requested)
          for security and reliability.
        </li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To deliver the templates you bought and send you download links.</li>
        <li>To give support and answer your questions.</li>
        <li>To keep the site secure and working, and to meet legal and tax obligations.</li>
      </ul>
      <p>We don&apos;t sell your personal information and we don&apos;t run advertising trackers on this site.</p>

      <h2>Who else handles your data</h2>
      <ul>
        <li>
          {MERCHANT.legal}: payments, tax, invoices and file delivery. See the{" "}
          <a href={MERCHANT.privacy}>{MERCHANT.name} privacy notice</a>.
        </li>
        <li>Our hosting provider, which serves the website.</li>
        <li>Our email provider, which sends order notifications and download links.</li>
      </ul>

      <h2>How long we keep it</h2>
      <p>
        We keep order records as long as tax and accounting rules require, and support emails for a reasonable period
        afterwards.
      </p>

      <h2>Your rights</h2>
      <p>
        Depending on where you live, you can ask to access, correct, export or delete your personal information, or
        object to how we use it. Email <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> and we&apos;ll respond within a
        reasonable time. You can also complain to your local data protection authority.
      </p>

      <h2>Cookies</h2>
      <p>
        The site itself doesn&apos;t set advertising or analytics cookies. {MERCHANT.name}&apos;s checkout may use cookies needed to
        process your payment.
      </p>

      <h2>Changes</h2>
      <p>We may update this policy. The date at the top shows the latest version.</p>
    </LegalPage>
  );
}
