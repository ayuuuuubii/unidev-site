import type { Metadata } from "next";
import Link from "next/link";
import { UHeader } from "@/components/u/UHeader";
import { UFooter } from "@/components/u/USections";
import { FlairButton } from "@/components/u/FlairButton";
import "@/components/u/tw.css";
import "@/components/u/u.css";

export const metadata: Metadata = { title: "Page not found" };

/** Any address that does not exist: LOOP is lost too. */
export default function NotFound() {
  return (
    <div className="u">
      <UHeader start="/" />
      <main id="main" className="u-section u-404">
        <div className="u-wrap">
          <p className="u-404-code u-display">404</p>
          <figure className="u-404-loop" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element -- 3 KB pixel sprite */}
            <img src="/studio/loop/loop-lost.webp" alt="" width={54} height={62} />
            <figcaption><b>LOOP</b> I took a wrong branch. So did you.</figcaption>
          </figure>
          <h1 className="u-404-title u-display">This page isn&apos;t here</h1>
          <p className="u-lead">The address may be old or mistyped. Start again from the home page or look through the app designs.</p>
          <div className="u-404-actions">
            <FlairButton href="/" burst={false}>Go home</FlairButton>
            <Link href="/designs" className="u-link">See the app designs →</Link>
          </div>
        </div>
      </main>
      <UFooter start="/" />
    </div>
  );
}
