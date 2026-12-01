import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Refund policy — uniDev" };

export default function Refunds() {
  return (
    <LegalPage title="Refund policy">
      <p>
        We want you to be happy with what you buy. Orders are processed by Paddle.com, our merchant of record, and
        refunds are paid back to your original payment method through Paddle.
      </p>

      <h2>14-day refund</h2>
      <p>
        You can ask for a refund within 14 days of purchase if a template doesn&apos;t work as shown on its live demo and
        we can&apos;t fix the problem, or if you were charged by mistake. Every template has a live demo you can open
        before buying, and the ZIP contains the same files.
      </p>

      <h2>When we may decline</h2>
      <p>
        A template is a downloadable file that can&apos;t be returned, so we may decline a refund when the files work as
        described and have already been published on a live site.
      </p>

      <h2>Bundles</h2>
      <p>
        The 14 days apply to the bundles too. If you&apos;ve only used part of a bundle, we may refund the price of the
        unused templates.
      </p>

      <h2>How to ask</h2>
      <p>
        Email <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> with your order number or the email used at checkout
        and a short note on what went wrong. We reply within 2 working days. You can also contact Paddle through the
        link in your order receipt at <a href="https://paddle.net">paddle.net</a>.
      </p>

      <h2>Your legal rights</h2>
      <p>This policy doesn&apos;t limit any refund or cancellation rights you have under consumer law where you live.</p>
    </LegalPage>
  );
}
