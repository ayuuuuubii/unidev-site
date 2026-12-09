import Link from "next/link";
import { Gradient, NAV_GRADIENT } from "./Gradient";

/** Navigation (Figma 30:7): light shader gradient bar, serif labels, MCP pill, Sign in and Get started. */
export function Nav() {
  return (
    <header className="relative z-20 flex flex-col items-center bg-[#ece8f8] px-5 py-[13px] lg:px-[163px]">
      <Gradient params={NAV_GRADIENT} />
      <div className="relative flex w-full max-w-[1114px] items-center justify-between font-serif4">
        <Link href="/" className="flex items-center gap-2" aria-label="uniDev Studio home">
          <img src="/home/logo.png" alt="" width={23} height={23} className="size-[23px] object-contain" />
          <span className="text-[21px] font-bold leading-[25px] tracking-[-0.75px] text-[#151b3c]">uniDev Studio</span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-6 md:flex">
          <Link href="/templates" className="flex items-center gap-1 text-[13px] font-medium leading-[18px] text-[#222745] hover:text-[#0000ea]">
            Design
            <img src="/home/nav-chevron.svg" alt="" width={11} height={11} className="size-[11px]" />
          </Link>
          <Link
            href="/claude"
            className="flex items-center gap-1.5 rounded-full border border-white/25 bg-[#15183c] py-[5px] pl-2.5 pr-3 text-[13px] font-bold leading-[18px] text-white transition-transform hover:-translate-y-px"
          >
            <img src="/home/mcp-symbol.png" alt="" width={16} height={16} className="size-4 object-contain" />
            MCP Claude
          </Link>
          <Link href="/freebies" className="text-[13px] font-medium leading-[18px] text-[#222745] hover:text-[#0000ea]">
            Community
          </Link>
          <a href="#pricing" className="text-[13px] font-medium leading-[18px] text-[#222745] hover:text-[#0000ea]">
            Pricing
          </a>
        </nav>
        <div className="flex items-center gap-[11px]">
          <Link
            href="/login"
            className="hidden rounded-full border border-[rgba(0,52,173,0.33)] px-[15px] py-2 text-[13px] font-medium leading-[18px] text-[#0034ad] transition-colors hover:bg-white/60 sm:block"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="rounded-full border border-[#0000ea] bg-[#0000ea] px-[15px] py-2 text-[13px] font-bold leading-[18px] text-white transition-colors hover:bg-[#1a1aff]"
          >
            Get started
          </Link>
        </div>
      </div>
    </header>
  );
}
