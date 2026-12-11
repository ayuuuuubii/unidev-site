import Link from "next/link";
import { safeHref, type Section } from "./doc";
import { ek, Img, T } from "./edit";
import { AuthSwitch } from "./AuthSwitch";

/** Navigation (Figma 30:7): a floating glass pill that stays on top while scrolling; every link is its own outlined pill. */
export function Nav({ s }: { s: Section }) {
  const p = s.props;
  const pill = "rounded-full border border-[rgba(15,42,34,0.14)] px-[15px] py-[7px] text-[13px] font-medium leading-[18px] text-[#0F2A22] transition-colors hover:bg-white/70";
  return (
    <header {...ek(s)} className="sticky top-0 z-30 -mb-[72px] flex h-[72px] flex-col items-center px-3 pt-3 sm:px-5 sm:pt-4">
      <div className="flex w-full max-w-[1114px] items-center justify-between rounded-full border border-white/80 bg-white/55 p-[7px] font-serif4 shadow-[0_8px_30px_-12px_rgba(6,40,30,0.25)] backdrop-blur-xl backdrop-saturate-150">
        <Link href="/" className={`flex items-center gap-2 py-[5px] pl-[10px] pr-[15px] ${pill}`} aria-label={`${p.brand} home`}>
          <Img s={s} f="logo" width={23} height={23} className="size-[23px] object-contain" />
          <T s={s} f="brand" className="text-[19px] font-bold leading-[23px] tracking-[-0.6px] text-[#0F2A22]" />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-2 md:flex">
          <T s={s} f="l1" as={Link} href={safeHref(p.l1Href)} className={pill} />
          <Link href="/library" className={`flex items-center gap-1.5 ${pill}`}>
            Library
            <span className="rounded-full bg-[#FF7A1A] px-1.5 py-[3px] text-[10px] font-extrabold uppercase leading-none tracking-[0.04em] text-[#2B1400]">New</span>
          </Link>
          <Link
            href={safeHref(p.mcpHref)}
            className={`flex items-center gap-1.5 font-bold ${pill}`}
          >
            <img src="/home/mcp-symbol.png" alt="" width={16} height={16} className="size-4 object-contain" />
            <T s={s} f="mcp" />
          </Link>
          <T s={s} f="l4" as={Link} href={safeHref(p.l4Href)} className={pill} />
        </nav>
        <AuthSwitch
          signedOut={
            <>
              <T s={s} f="signIn" as={Link} href={safeHref(p.signInHref)} className={`hidden sm:block ${pill}`} />
              <T s={s} f="cta" as={Link} href={safeHref(p.ctaHref)} className="rounded-full border border-[#FF7A1A] bg-[#FF7A1A] px-[17px] py-[7px] text-[13px] font-bold leading-[18px] text-[#2B1400] transition-colors hover:bg-[#FF8F3D]" />
            </>
          }
          signedIn={
            <>
              <Link href="/account" className={`hidden sm:block ${pill}`}>My account</Link>
              <Link href="/studio/new" className="rounded-full border border-[#FF7A1A] bg-[#FF7A1A] px-[17px] py-[7px] text-[13px] font-bold leading-[18px] text-[#2B1400] transition-colors hover:bg-[#FF8F3D]">Open Studio</Link>
            </>
          }
        />
      </div>
    </header>
  );
}
