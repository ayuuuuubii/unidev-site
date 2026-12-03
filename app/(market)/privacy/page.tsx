import type { Metadata } from "next";
import Link from "next/link";
import { Legal } from "@/components/market/Legal";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function Privacy() {
  return (
    <Legal title="Privacy Policy" lead={`What personal information unidev.online (${LEGAL.legalName}, ${LEGAL.country}) collects, why, and the choices you have.`}>
      <h2>What we collect</h2>
      <ul>
        <li><strong>Account:</strong> your name, email address and password (stored only as a secure hash by our authentication provider).</li>
        <li><strong>Billing details you enter:</strong> country, and optionally company, address and VAT ID, used on your invoices.</li>
        <li><strong>Purchases:</strong> what you bought, when, the amounts and the order and invoice numbers. Card details go straight to Polar; we never see them.</li>
        <li><strong>Downloads:</strong> which product files you downloaded and when, so we can help if a download fails.</li>
        <li><strong>Support:</strong> the tickets and emails you send us.</li>
        <li><strong>Technical data:</strong> standard server logs (IP address, browser, pages requested) kept by our host for security.</li>
      </ul>

      <h2>Why we use it</h2>
      <ul>
        <li>To run your account and give you your files, invoices and order history.</li>
        <li>To answer support requests.</li>
        <li>To keep the site secure and to meet tax and accounting obligations.</li>
      </ul>
      <p>We don&apos;t sell personal information and we don&apos;t use advertising trackers.</p>

      <h2>Who processes it for us</h2>
      <ul>
        <li>Polar Software, Inc.: payments, tax and receipts, as merchant of record (<a href="https://polar.sh/legal/privacy">Polar privacy policy</a>).</li>
        <li>Supabase: our database and sign-in service.</li>
        <li>Vercel: hosting.</li>
        <li>Resend: sending account and order emails.</li>
      </ul>

      <h2>How long we keep it</h2>
      <p>Account data stays while your account is open. Order and invoice records are kept as long as tax law requires, even after you close your account. Download logs and support tickets are kept for up to three years.</p>

      <h2>Your rights</h2>
      <p>Depending on where you live, you can ask to access, correct, export or delete your data, or object to how we use it. Update your billing details in <Link href="/account/settings">Account Settings</Link>, or email <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>. You can also complain to your local data protection authority.</p>

      <h2>Cookies</h2>
      <p>We use only the cookies needed to keep you signed in, and local storage to remember your cart. Polar&apos;s checkout page may set cookies needed to take the payment.</p>

      <h2>Changes</h2>
      <p>We may update this policy; the date above shows the current version.</p>
    </Legal>
  );
}
