import { UHeader } from "@/components/u/UHeader";
import { UFooter } from "@/components/u/USections";
import { MarketProviders } from "@/components/market/Providers";
import { getSettings, themeCss } from "@/lib/site";
import "../market.css";
import "@/components/market/theme.css";
import "@/components/u/tw.css";
import "@/components/u/u.css";

export default async function MarketLayout({ children }: { children: React.ReactNode }) {
  const { theme } = await getSettings();
  return (
    <div className="u mk">
      <style>{themeCss(theme)}</style>
      <a className="mk-skip" href="#main">Skip to content</a>
      <MarketProviders>
        <UHeader start="/studio/new" />
        <main id="main">{children}</main>
        <UFooter start="/studio/new" />
      </MarketProviders>
    </div>
  );
}
