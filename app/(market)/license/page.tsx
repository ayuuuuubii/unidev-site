import type { Metadata } from "next";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { Legal } from "@/components/market/Legal";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "License" };

const CAN = [
  "Use the product in unlimited personal and commercial projects of your own.",
  "Use it in one project for one client per purchase (buy it again for each further client project).",
  "Change, combine and restyle the code and designs however you like.",
  "Sell the finished site or app you build with it, as long as the product isn't offered as a template.",
];
const CANT = [
  "Resell, share, give away or publish the original files, or a lightly changed copy, as a template, theme, UI kit or code sample.",
  "Upload the files to a marketplace, a public repository or a design community.",
  "Use the product in a tool that lets others generate or download templates.",
  "Claim the original design as your own work.",
];

export default function License() {
  return (
    <Legal title="License" lead="One license covers every product on unidev.online: free and paid templates, dashboards, e-commerce templates and mobile app designs.">
      <h2>You can</h2>
      <ul className="mk-checks">{CAN.map((t) => <li key={t}><Check aria-hidden="true" /> {t}</li>)}</ul>

      <h2>You can&apos;t</h2>
      <ul className="mk-checks">{CANT.map((t) => <li key={t}><X aria-hidden="true" style={{ background: "var(--mk-danger-soft)", color: "var(--mk-danger)" }} /> {t}</li>)}</ul>

      <h2>Ownership</h2>
      <p>{LEGAL.legalName} keeps ownership of the original code and designs. You own what you build with them and your own content. The license is yours for life, is not transferable and covers updates to the version you bought.</p>

      <h2>Photos, fonts and icons</h2>
      <p>Images and fonts in the demos come from sources that allow commercial use; each product&apos;s README lists them. Replace sample photos with your own if you need exclusive rights.</p>

      <h2>Free products</h2>
      <p>Free products use the same license. You may not resell or redistribute them either.</p>

      <h2>Ending the license</h2>
      <p>The license ends if the purchase is refunded or charged back, or if you break these terms. When it ends you must stop using the files in new projects.</p>

      <h2>Questions</h2>
      <p>Not sure your project is covered? Email <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> before you buy. See also the <Link href="/terms">Terms &amp; Conditions</Link>.</p>
    </Legal>
  );
}
