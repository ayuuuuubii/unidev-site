import type { Metadata } from "next";
import Link from "next/link";
import { Legal } from "@/components/market/Legal";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Refund Policy" };

export default function Refunds() {
  return (
    <Legal title="Refund Policy" lead="uniDev Studio is free to try: 2 free generations, and changes are free. This policy covers uniDev Pro and designs bought from uniDev before the studio.">
      <h2>uniDev Pro</h2>
      <ul>
        <li><strong>First payment:</strong> if Pro isn&apos;t right for you, ask within 14 days of your first payment and we refund it in full.</li>
        <li><strong>Renewals:</strong> monthly and yearly renewals aren&apos;t refunded, but you can cancel any time before the next one from <strong>Manage billing</strong> in your account, and Pro stays on until the paid period ends.</li>
        <li><strong>Charged by mistake:</strong> a double charge or a renewal after you cancelled is always refunded.</li>
      </ul>
      <p>When a Pro refund goes through, Pro stops on your account. The apps you designed stay yours.</p>

      <h2>AI costs</h2>
      <p>The AI that designs your apps runs on your own account with your AI provider (for example Anthropic). We don&apos;t charge for it and can&apos;t refund it; contact your provider about those charges.</p>

      <h2>Designs bought before the studio: when you can get a refund</h2>
      <ul>
        <li>The product doesn&apos;t work as shown in its live demo and we can&apos;t fix it within a reasonable time.</li>
        <li>You bought the same product twice.</li>
        <li>You were charged by mistake.</li>
      </ul>
      <p>Ask within 14 days of the purchase.</p>

      <h2>When we may decline</h2>
      <p>Digital files can&apos;t be returned. We may decline a refund when the files work as described and you&apos;ve downloaded them, or when you simply changed your mind after downloading.</p>

      <h2>How to ask</h2>
      <p>Open a ticket in the <Link href="/account/support">Support Center</Link> with the topic Payment and the order it&apos;s about, or email <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>. We reply within two business days.</p>

      <h2>What happens next</h2>
      <p>Refunds are paid back to your original payment method by Polar, our merchant of record, usually within 5 to 10 business days. When a refund goes through, the product is removed from your downloads and its license ends.</p>

      <h2>Your legal rights</h2>
      <p>This policy doesn&apos;t limit any rights you have under consumer law where you live.</p>
    </Legal>
  );
}
