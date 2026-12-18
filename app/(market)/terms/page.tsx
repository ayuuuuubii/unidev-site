import type { Metadata } from "next";
import Link from "next/link";
import { Legal } from "@/components/market/Legal";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default function Terms() {
  return (
    <Legal title="Terms & Conditions" lead={`These terms apply when you create an account or use unidev.online, run by ${LEGAL.legalName} in ${LEGAL.country}. By using the studio you agree to them.`}>
      <h2>What uniDev is</h2>
      <p>uniDev Studio designs mobile apps for iPhone and Android from your idea. You describe the app, you can pick one of our apps as a reference for quality and feel, and an AI designs the screens. You can then ask for changes in the chat. Each change is saved as a new version, and Undo brings back the one before.</p>

      <h2>Your AI, your account with the AI provider</h2>
      <p>Your 2 free generations and uniDev Pro Studio designs run on uniDev&apos;s own design engine, LOOP, at our cost. Everything else is done by your own AI, in one of two ways:</p>
      <ul>
        <li><strong>On the website</strong>, with your own Anthropic API key. The key stays in your browser and is sent with each request; we pass it to Anthropic for that request only and never store it. Anthropic bills the AI use to your Anthropic account, under <a href="https://www.anthropic.com/legal/commercial-terms">Anthropic&apos;s terms</a>.</li>
        <li><strong>With the uniDev connector</strong> in your own Claude (or another assistant that supports it). Your assistant does the work under your plan with its provider.</li>
      </ul>
      <p>You are responsible for your key and for the costs your AI provider charges you. Keep the key secret and delete it from your browser if you share the device.</p>

      <h2>Free generations</h2>
      <p>Each account gets 2 free generations. A generation is a new app with its first 6 screens, counted once it is saved, on the website or through the connector. Asking for changes to an app you already have is free. Deleting a project does not give a generation back.</p>

      <h2>uniDev Pro</h2>
      <ul>
        <li><strong>Price:</strong> monthly or yearly, as shown on <Link href="/pro">uniDev Pro</Link> at checkout. The founding offer lowers the first year of the yearly plan only. Polar, our merchant of record, takes the payment and adds any sales tax or VAT.</li>
        <li><strong>Renewal:</strong> your plan renews automatically at the end of each month or year until you cancel.</li>
        <li><strong>Cancelling:</strong> cancel any time from <strong>Manage billing</strong> in your account. Pro stays on until the end of the period you paid for, then stops; nothing more is charged.</li>
        <li><strong>What&apos;s included:</strong> the uniDev MCP connector for your own AI agent, the mobile library and uniDev Skills, a new app kit each month, website to app, and Studio designs, as listed on the Pro page.</li>
        <li><strong>Fair limits:</strong> up to 100 Studio designs and 30 websites turned into apps in any 30 days. Apps your own agent makes through the connector are not limited. We may change these limits for future periods with notice.</li>
        <li><strong>Price changes:</strong> we tell you before a new price applies, and it starts at your next renewal.</li>
      </ul>

      <h2>Website to app</h2>
      <p>Only enter a website that is yours or that you have the right to use. We read that public page once to design your app; some websites block automatic reading and can&apos;t be used. You are responsible for the names, logos, photos and text the app takes from the website.</p>

      <h2>Your account</h2>
      <p>You need an account to generate and save apps. Keep your password safe; you are responsible for activity on your account. Tell us at <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> if you think someone else has used it. One person, one account: don&apos;t open extra accounts to get more free generations.</p>

      <h2>Who owns the designs</h2>
      <p>The apps you generate are yours: you can use, change and sell what you build with them, in your own projects and for clients. We claim no ownership of them. The uniDev Studio itself, our prompts and instructions, and the reference apps stay ours; see the <Link href="/license">license</Link>. AI output can resemble other work, so check names, logos and content before you publish an app.</p>

      <h2>What you put in</h2>
      <p>Only describe ideas and use content you have the right to use. Don&apos;t ask the studio to copy another company&apos;s app, brand or trademarks, or to make anything unlawful, hateful or deceptive. We may refuse or remove such projects and suspend accounts that keep doing it.</p>

      <h2>Your saved projects</h2>
      <p>Your projects are saved in your account under <Link href="/account/projects">My projects</Link>, with their last 50 versions. You can delete a project at any time; deleting it removes every version and can&apos;t be undone. Keep your own copy of anything important: the service is new and we may change how projects are stored, with notice.</p>

      <h2>Designs bought before the studio</h2>
      <p>If you bought a design when uniDev sold templates, your files stay in <Link href="/account/downloads">My Downloads</Link> under the <Link href="/license">license</Link> you bought them with, and our <Link href="/refunds">refund policy</Link> still applies to those orders.</p>

      <h2>Acceptable use</h2>
      <p>Don&apos;t use the site to break the law, attack it, scrape it at scale, get around the free or Pro limits, share a Pro account, or get files you haven&apos;t bought. We may suspend accounts that do.</p>

      <h2>Liability</h2>
      <p>AI-generated designs can contain mistakes and are provided as they are, without a promise of particular results; review them before you use them. To the extent the law allows, we aren&apos;t liable for indirect or lost-profit losses, or for charges from your AI provider. Nothing here limits rights you have under consumer law where you live.</p>

      <h2>Changes and governing law</h2>
      <p>We may update these terms; the version on this page applies from the date above. These terms are governed by the laws of {LEGAL.country}, unless the consumer law where you live gives you the right to use your local courts.</p>

      <h2>Contact</h2>
      <p>Email <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>. See also our <Link href="/privacy">Privacy Policy</Link>.</p>
    </Legal>
  );
}
