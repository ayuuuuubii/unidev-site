"use client";

/**
 * Distinct, high-craft starter wireframe previews per screen slot so the canvas
 * immediately looks like a flagship Figma / Framer product flow instead of 6 identical blocks.
 */
export function ScreenWireframe({ label, index, dark, android }: { label: string; index: number; dark: boolean; android: boolean }) {
  const variant = index % 6;
  const card = dark ? "border-white/[0.07] bg-[#16161E]" : "border-black/[0.06] bg-white";
  const barStrong = dark ? "bg-white/80" : "bg-[#111114]/80";
  const barMid = dark ? "bg-white/45" : "bg-[#111114]/45";
  const barSoft = dark ? "bg-white/18" : "bg-[#111114]/15";

  return (
    <span className={`absolute inset-0 flex flex-col p-3.5 pt-2.5 ${dark ? "bg-[#0D0D12]" : "bg-[#FAFAFC]"}`} aria-hidden="true">
      {/* Realistic OS Status Bar */}
      <span className={`mb-3 flex items-center justify-between px-1 text-[8.5px] font-bold tabular-nums ${dark ? "text-white/75" : "text-[#111114]/75"}`}>
        <span>9:41</span>
        <span className="flex items-center gap-1">
          <span className="inline-flex items-end gap-[1.5px]">
            <span className={`h-[4px] w-[2px] rounded-full ${dark ? "bg-white/75" : "bg-black/75"}`} />
            <span className={`h-[6px] w-[2px] rounded-full ${dark ? "bg-white/75" : "bg-black/75"}`} />
            <span className={`h-[8px] w-[2px] rounded-full ${dark ? "bg-white/75" : "bg-black/75"}`} />
          </span>
          <span className={`ml-0.5 inline-block h-[7px] w-[13px] rounded-[2px] border p-[1px] ${dark ? "border-white/50" : "border-black/45"}`}>
            <span className={`block h-full w-3/4 rounded-[1px] ${dark ? "bg-white/80" : "bg-black/80"}`} />
          </span>
        </span>
      </span>

      {/* Variant 0: Welcome / Hero Onboarding */}
      {variant === 0 && (
        <span className="flex flex-1 flex-col gap-3">
          <span className={`relative flex flex-1 flex-col justify-end gap-2 overflow-hidden rounded-2xl border p-3.5 ${
            dark
              ? "border-[#E8A850]/35 bg-gradient-to-br from-[#E8A850]/35 via-[#F2B95E]/15 to-[#12121A]"
              : "border-[#E8A850]/25 bg-gradient-to-br from-[#FFF4DF] via-[#F5F3FF] to-white"
          }`}>
            <span className="mb-auto flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#E8A850] to-[#F2B95E] text-[11px] font-black text-[#0E0E12] shadow-md">✦</span>
            <span className={`text-[8.5px] font-extrabold uppercase tracking-[0.1em] ${dark ? "text-[#F5CF8E]" : "text-[#8A5300]"}`}>{label}</span>
            <span className={`h-3 w-4/5 rounded-full ${barStrong}`} />
            <span className={`h-2 w-3/5 rounded-full ${barMid}`} />
          </span>
          <span className="flex flex-col gap-2">
            <span className="flex h-9 w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#E8A850] to-[#D4892A] text-[10px] font-bold text-[#0E0E12] shadow-[0_8px_20px_-6px_rgba(232,168,80,0.65)]">
              Get Started
            </span>
            <span className={`flex h-8 w-full items-center justify-center rounded-xl border text-[9.5px] font-semibold ${card} ${dark ? "text-white/65" : "text-black/65"}`}>
              Sign In
            </span>
          </span>
        </span>
      )}

      {/* Variant 1: Home / Menu Bento Grid */}
      {variant === 1 && (
        <span className="flex flex-1 flex-col gap-2.5">
          <span className="flex items-center justify-between">
            <span className="flex flex-col gap-1">
              <span className={`h-2.5 w-20 rounded-full ${barStrong}`} />
              <span className={`h-1.5 w-14 rounded-full ${barSoft}`} />
            </span>
            <span className="size-6 rounded-full bg-gradient-to-br from-[#E8A850]/40 to-[#10B981]/40" />
          </span>
          <span className="flex gap-1.5">
            <span className="rounded-full bg-[#E8A850] px-2.5 py-1 text-[8px] font-bold text-[#0E0E12]">All</span>
            <span className={`rounded-full border px-2.5 py-1 text-[8px] font-semibold ${card} ${dark ? "text-white/60" : "text-black/60"}`}>Popular</span>
            <span className={`rounded-full border px-2.5 py-1 text-[8px] font-semibold ${card} ${dark ? "text-white/60" : "text-black/60"}`}>New</span>
          </span>
          <span className="grid flex-1 grid-cols-2 gap-2">
            {[
              "from-[#E8A850]/30 to-[#F2B95E]/10",
              "from-[#10B981]/25 to-[#059669]/10",
              "from-[#F59E0B]/25 to-[#EA580C]/10",
              "from-[#EC4899]/25 to-[#F2B95E]/10",
            ].map((grad, idx) => (
              <span key={idx} className={`flex flex-col gap-1.5 rounded-xl border p-2 ${card}`}>
                <span className={`h-14 w-full rounded-lg bg-gradient-to-br ${grad}`} />
                <span className={`h-2 w-3/4 rounded-full ${barStrong}`} />
                <span className={`h-1.5 w-1/2 rounded-full ${barSoft}`} />
              </span>
            ))}
          </span>
        </span>
      )}

      {/* Variant 2: Search & Discovery */}
      {variant === 2 && (
        <span className="flex flex-1 flex-col gap-2.5">
          <span className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 ${card}`}>
            <span className="size-3 rounded-full border-2 border-[#F0B860]" />
            <span className={`h-2 w-24 rounded-full ${barSoft}`} />
          </span>
          <span className="flex flex-wrap gap-1.5">
            {["Trending", "Fast", "Top rated", "Nearby"].map((t) => (
              <span key={t} className={`rounded-lg border px-2 py-1 text-[8px] font-semibold ${card} ${dark ? "text-white/65" : "text-black/65"}`}>
                {t}
              </span>
            ))}
          </span>
          <span className="flex flex-1 flex-col gap-2 pt-1">
            {[0, 1, 2, 3].map((r) => (
              <span key={r} className={`flex items-center gap-2.5 rounded-xl border p-2 ${card}`}>
                <span className={`size-8 shrink-0 rounded-lg ${r === 0 ? "bg-[#E8A850]/30" : dark ? "bg-white/10" : "bg-black/8"}`} />
                <span className="flex flex-1 flex-col gap-1.5">
                  <span className={`h-2 w-3/4 rounded-full ${barStrong}`} />
                  <span className={`h-1.5 w-1/2 rounded-full ${barSoft}`} />
                </span>
              </span>
            ))}
          </span>
        </span>
      )}

      {/* Variant 3: Item / Detail Showcase */}
      {variant === 3 && (
        <span className="flex flex-1 flex-col gap-2.5">
          <span className={`relative h-36 w-full overflow-hidden rounded-2xl border ${
            dark ? "border-[#E8A850]/30 bg-gradient-to-br from-[#E8A850]/30 via-[#1C1C28] to-[#0D0D12]" : "border-[#E8A850]/20 bg-gradient-to-br from-[#FFF4DF] to-[#F4F4F6]"
          }`}>
            <span className="absolute right-2.5 top-2.5 rounded-full bg-black/40 px-2 py-0.5 text-[8px] font-bold text-white backdrop-blur">★ 4.9</span>
          </span>
          <span className="flex items-center justify-between pt-0.5">
            <span className={`h-3 w-28 rounded-full ${barStrong}`} />
            <span className="rounded-md bg-[#10B981]/20 px-1.5 py-0.5 text-[9px] font-extrabold text-[#10B981]">$24</span>
          </span>
          <span className={`h-2 w-full rounded-full ${barSoft}`} />
          <span className={`h-2 w-4/5 rounded-full ${barSoft}`} />
          <span className="mt-1 grid grid-cols-3 gap-1.5">
            {["S", "M", "L"].map((s, idx) => (
              <span key={s} className={`flex h-7 items-center justify-center rounded-lg border text-[9px] font-bold ${idx === 1 ? "border-[#E8A850] bg-[#E8A850]/20 text-[#F5CF8E]" : `${card} ${dark ? "text-white/60" : "text-black/60"}`}`}>
                {s}
              </span>
            ))}
          </span>
          <span className="mt-auto flex h-9 w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#E8A850] to-[#D4892A] text-[10px] font-bold text-[#0E0E12]">
            Add to Bag
          </span>
        </span>
      )}

      {/* Variant 4: Basket / Checkout */}
      {variant === 4 && (
        <span className="flex flex-1 flex-col gap-2.5">
          <span className={`h-3 w-24 rounded-full ${barStrong}`} />
          {[0, 1].map((r) => (
            <span key={r} className={`flex items-center gap-2.5 rounded-xl border p-2.5 ${card}`}>
              <span className="size-9 shrink-0 rounded-lg bg-gradient-to-br from-[#E8A850]/30 to-[#F2B95E]/15" />
              <span className="flex flex-1 flex-col gap-1.5">
                <span className={`h-2 w-3/4 rounded-full ${barStrong}`} />
                <span className={`h-1.5 w-1/3 rounded-full ${barSoft}`} />
              </span>
              <span className={`rounded-md px-1.5 py-0.5 text-[8.5px] font-bold ${dark ? "bg-white/10 text-white" : "bg-black/6 text-black"}`}>×1</span>
            </span>
          ))}
          <span className={`mt-auto flex flex-col gap-1.5 rounded-xl border p-2.5 ${card}`}>
            <span className="flex justify-between"><span className={`h-1.5 w-12 rounded-full ${barSoft}`} /><span className={`h-1.5 w-8 rounded-full ${barMid}`} /></span>
            <span className="flex justify-between"><span className={`h-2 w-14 rounded-full ${barStrong}`} /><span className="text-[9.5px] font-extrabold text-[#F5CF8E]">$48.00</span></span>
          </span>
          <span className="flex h-9 w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#E8A850] to-[#D4892A] text-[10px] font-bold text-[#0E0E12]">
            Pay Now
          </span>
        </span>
      )}

      {/* Variant 5: Orders / Profile Activity */}
      {variant === 5 && (
        <span className="flex flex-1 flex-col gap-2.5">
          <span className={`flex items-center gap-2.5 rounded-2xl border p-3 ${
            dark ? "border-[#10B981]/30 bg-gradient-to-br from-[#10B981]/20 to-[#14141C]" : "border-[#10B981]/25 bg-[#ECFDF5]"
          }`}>
            <span className="flex size-8 items-center justify-center rounded-full bg-[#10B981] text-[10px] font-black text-white">✓</span>
            <span className="flex flex-1 flex-col gap-1">
              <span className="text-[8.5px] font-extrabold uppercase tracking-[0.08em] text-[#10B981]">In Progress</span>
              <span className={`h-2 w-3/4 rounded-full ${barStrong}`} />
            </span>
          </span>
          <span className={`flex flex-1 flex-col gap-2.5 rounded-xl border p-3 ${card}`}>
            {[1, 2, 3].map((step) => (
              <span key={step} className="flex items-center gap-2">
                <span className={`size-2.5 rounded-full ${step <= 2 ? "bg-[#E8A850]" : dark ? "bg-white/20" : "bg-black/15"}`} />
                <span className={`h-2 flex-1 rounded-full ${step <= 2 ? barMid : barSoft}`} />
              </span>
            ))}
          </span>
          <span className={`flex h-8 w-full items-center justify-center rounded-xl border text-[9.5px] font-semibold ${card} ${dark ? "text-white/70" : "text-black/70"}`}>
            View Receipt
          </span>
        </span>
      )}

      {/* Home Indicator Bar (iOS) */}
      {!android && (
        <span className={`mx-auto mt-2.5 h-[3.5px] w-16 rounded-full ${dark ? "bg-white/25" : "bg-black/20"}`} />
      )}
    </span>
  );
}
