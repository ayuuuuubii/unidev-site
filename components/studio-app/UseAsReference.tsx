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
      className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e7c61] ${
        on ? "bg-[#e3f4ec] text-[#0e7c61] shadow-[inset_0_0_0_1.5px_#5DC8A0]" : "bg-[#0F2A22] text-white hover:bg-[#17402f]"
      }`}
    >
      {on ? "Reference picked" : "Use as reference"}
      <span className="sr-only"> : {name}</span>
    </button>
  );
}
