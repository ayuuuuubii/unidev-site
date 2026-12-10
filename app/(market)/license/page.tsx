import type { Metadata } from "next";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { Legal } from "@/components/market/Legal";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "License" };

const CAN = [
  "Use the apps you generate in the studio in unlimited personal and commercial projects, including client work.",
  "Change, combine and restyle the generated screens however you like, and build the real app from them.",
  "Sell the finished app or site you build.",
  "Use the reference apps as inspiration for your own generations.",
];
const CANT = [
  "Copy, resell or publish the reference apps' screens, or the studio's prompts and instructions, as a template, UI kit or tool.",
  "Use the studio to copy another company's app, brand or trademarks.",
  "Use the studio or the connector to build a service that generates designs for others at scale.",
  "Resell, share or publish the files of designs bought before the studio, as described below.",
];

export default function License() {
  return (
    <Legal title="License" lead="What you can do with the apps you design in uniDev Studio, and with designs you bought from uniDev before the studio.">
      <h2>You can</h2>
      <ul className="mk-checks">{CAN.map((t) => <li key={t}><Check aria-hidden="true" /> {t}</li>)}</ul>

      <h2>You can&apos;t</h2>
      <ul className="mk-checks">{CANT.map((t) => <li key={t}><X aria-hidden="true" style={{ background: "var(--mk-danger-soft)", color: "var(--mk-danger)" }} /> {t}</li>)}</ul>

      <h2>Ownership</h2>
      <p>The apps you generate are yours, together with your own content. {LEGAL.legalName} keeps ownership of the studio, its prompts and instructions, and the reference apps. Your use of the AI is also covered by your AI provider&apos;s terms.</p>

      <h2>Fonts and images</h2>
      <p>Generated screens use Google Fonts, which are free for commercial use, and draw images with CSS and SVG. Replace sample content with your own before you publish.</p>

      <h2>Designs bought before the studio</h2>
      <p>Templates and app designs bought from uniDev keep their original license: use them in unlimited projects of your own and in one client project per purchase, change them freely, and don&apos;t resell, share or publish the original files, or a lightly changed copy, as a template or kit. That license is yours for life and ends only if the purchase is refunded or charged back, or if you break these terms.</p>

      <h2>Questions</h2>
      <p>Not sure your project is covered? Email <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>. See also the <Link href="/terms">Terms &amp; Conditions</Link>.</p>
    </Legal>
  );
}
