import Link from "next/link";
import { requireAdmin } from "@/lib/admin";

export const metadata = { title: "Design with Figma/Framer" };

/** How to bring your own designs onto the site, from the quickest to the most integrated. */
export default async function Guide() {
  await requireAdmin();
  return (
    <>
      <header className="ad-head"><div><h1>Design with Figma or Framer</h1><p>Three ways to put your own design on the site, from quickest to most integrated.</p></div></header>

      <section className="ad-card">
        <h2>1. A whole page from Framer or Figma Sites (no code)</h2>
        <ol className="ad-steps">
          <li>Design the page in Framer (or Figma Sites) and press <b>Publish</b>.</li>
          <li>Copy the published link, for example <code>https://your-site.framer.website/promo</code>.</li>
          <li>Here: <Link className="mk-link" href="/admin/pages">Pages</Link> → New page → <b>Framer or Figma Sites (link)</b>, paste the link, tick <b>Live</b>.</li>
          <li>It shows at <code>unidev.online/l/your-page</code>. Edit it in Framer and publish again: the site follows within a minute.</li>
        </ol>
        <p className="ad-muted">Best for campaign and landing pages. These pages don&apos;t have the site&apos;s header, cart or account.</p>
      </section>

      <section className="ad-card">
        <h2>2. Exported code (HTML)</h2>
        <ol className="ad-steps">
          <li>Export HTML from your tool (Framer code export, a Figma-to-HTML plugin, Webflow, or anything that gives a single HTML file).</li>
          <li>Pages → New page → <b>HTML (paste code)</b>, paste, tick <b>Live</b>. Small pieces can go into a builder page with the <b>Custom HTML</b> block instead.</li>
        </ol>
      </section>

      <section className="ad-card">
        <h2>3. A new section of the site, made from your Figma design</h2>
        <p className="ad-muted">For a section that should feel built into the site (same header, cart and buttons) and that you can drag onto any page afterwards.</p>
        <ol className="ad-steps">
          <li>Design the section in Figma as one frame. Right-click the frame → <b>Copy link to selection</b>.</li>
          <li>Open Claude Code in the site folder and paste: <code>Turn this Figma frame into a new page-builder block: &lt;link&gt;</code>. Claude reads the design from Figma and adds the block.</li>
          <li>Once it&apos;s deployed, the new block appears in the builder&apos;s list. Drag it onto any page and change its texts and images yourself.</li>
        </ol>
        <p className="ad-muted">A section you like on another website works too: send Claude a screenshot instead of a Figma link.</p>
      </section>

      <section className="ad-card">
        <h2>Everyday changes, no code needed</h2>
        <ul className="ad-steps">
          <li><Link className="mk-link" href="/admin/products">Products</Link>: prices, texts, pictures, ZIP and Figma files, visible or hidden.</li>
          <li><Link className="mk-link" href="/admin/pages/home">Home page builder</Link>: move, remove and add sections, edit their texts.</li>
          <li><Link className="mk-link" href="/admin/theme">Theme & texts</Link>: colours, roundness, announcement, footer.</li>
        </ul>
      </section>
    </>
  );
}
