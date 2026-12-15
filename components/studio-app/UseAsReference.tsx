"use client";

import { useRouter } from "next/navigation";
import { refById, setReference } from "./launch";
import { useReference } from "./useReference";

/** Makes one of our designs the AI's reference, then takes the visitor to the prompt box on the home page. */
export function UseAsReference({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [picked] = useReference();
  const on = picked?.id === id;
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => {
        setReference(refById(id));
        router.push("/#prompt");
      }}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8a850] ${
        on ? "border-2 border-[#0e0e12] bg-[#e8a850] text-[#0e0e12] shadow-[0_3px_0_#0e0e12]" : "border-2 border-[#0e0e12] bg-[#0e0e12] text-white shadow-[0_3px_0_#8a5300] hover:bg-[#e8a850] hover:text-[#0e0e12]"
      }`}
    >
      {on ? "Reference picked" : "Use as reference"}
      <span className="sr-only"> : {name}</span>
    </button>
  );
}
