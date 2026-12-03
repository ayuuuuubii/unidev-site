import type { Metadata } from "next";
import Link from "next/link";
import { Legal } from "@/components/market/Legal";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default function Terms() {
  return (
    <Legal title="Terms & Conditions" lead={`These terms apply when you create an account or buy from unidev.online, run by ${LEGAL.legalName} in ${LEGAL.country}. By placing an order you agree to them.`}>
      <h2>What we sell</h2>
      <p>Digital products only: website templates, landing pages, dashboards, e-commerce templates and mobile app designs. Each product is a set of files (HTML, CSS and JavaScript, and a Figma file where the product page says so) delivered as a download. We don&apos;t sell services and we don&apos;t build or host sites.</p>

      <h2>Your account</h2>
      <p>You need an account to buy or claim a product, so your purchases stay available to download again. Keep your password safe; you are responsible for activity on your account. Tell us at <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> if you think someone else has used it.</p>

      <h2>Prices and payment</h2>
      <p>Prices are one-time payments in US dollars. There are no subscriptions or memberships. Payment is processed by Polar Software, Inc., our merchant of record, which collects the payment, adds sales tax or VAT where it applies and appears on your statement. Polar&apos;s <a href="https://polar.sh/legal/terms">terms</a> also apply to the payment.</p>

      <h2>Delivery</h2>
      <p>Your files unlock in <Link href="/account/downloads">My Downloads</Link> as soon as Polar confirms the payment, usually within seconds, and we email you a confirmation. You can download them again whenever you need. If a file is missing or broken, open a ticket in the <Link href="/account/support">Support Center</Link>.</p>

      <h2>License</h2>
      <p>Every purchase comes with the <Link href="/license">unidev.online Standard License</Link>. In short: use the product in unlimited projects of your own and in one client project per purchase, change it as you like, and don&apos;t resell or share the files.</p>

      <h2>Updates</h2>
      <p>When we update a product you own, the new version replaces the old one in your downloads at no cost. We may retire a product from sale; if we do, you keep access to the version you bought.</p>

      <h2>Refunds</h2>
      <p>See our <Link href="/refunds">refund policy</Link>. Because files can be downloaded immediately, refunds are limited to products that don&apos;t work as shown in their live demo, duplicate purchases and mistakes.</p>

      <h2>Acceptable use</h2>
      <p>Don&apos;t use the site to break the law, attack it, scrape it at scale, or try to get files you haven&apos;t bought. We may suspend accounts that do.</p>

      <h2>Liability</h2>
      <p>Products are provided as shown in their live demos, without a promise of particular results. To the extent the law allows, we aren&apos;t liable for indirect or lost-profit losses, and our total liability for an order is limited to what you paid for it. Nothing here limits rights you have under consumer law where you live.</p>

      <h2>Changes and governing law</h2>
      <p>We may update these terms; the version on this page applies to orders placed after the date above. These terms are governed by the laws of {LEGAL.country}, unless the consumer law where you live gives you the right to use your local courts.</p>

      <h2>Contact</h2>
      <p>Email <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>. See also our <Link href="/privacy">Privacy Policy</Link>.</p>
    </Legal>
  );
}
