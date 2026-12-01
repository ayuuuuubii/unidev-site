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

      <h2>Website templates</h2>
      <p>
        You can ask for a refund within 14 days of purchase if the template doesn&apos;t work as described and we
        can&apos;t fix the problem. Because a template is a downloadable file that can&apos;t be returned, we may decline
        a refund when the files have been used on a live site and nothing was wrong with them.
      </p>

      <h2>Web apps and automation systems</h2>
      <p>
        If we haven&apos;t started setting up your order, you can cancel within 14 days for a full refund. Once setup has
        started, we refund the part of the work not yet done. If we can&apos;t deliver what the order describes, we refund
        in full.
      </p>

      <h2>Custom projects</h2>
      <p>
        Refunds and milestones for a custom project follow the written quote you accepted. If we can&apos;t deliver the
        agreed scope, we refund payments for the work not delivered.
      </p>

      <h2>How to ask</h2>
      <p>
        Email <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> with your order number or the email used at checkout
        and a short note on what went wrong. We reply within 2 working days. You can also contact Paddle through the
        link in your order receipt at <a href="https://paddle.net">paddle.net</a>.
      </p>

      <h2>Your legal rights</h2>
      <p>
        This policy doesn&apos;t limit any refund or cancellation rights you have under consumer law where you live.
      </p>
    </LegalPage>
  );
}
