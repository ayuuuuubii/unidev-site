import type { Metadata } from "next";
import Link from "next/link";
import { Legal } from "@/components/market/Legal";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Refund Policy" };

export default function Refunds() {
  return (
    <Legal title="Refund Policy" lead="Every product has a live demo you can open before buying, so you see exactly what you get. If something still goes wrong, here's how refunds work.">
      <h2>When you can get a refund</h2>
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
