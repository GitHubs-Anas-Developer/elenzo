"use client";

import { Check, Circle } from "lucide-react";

const availabilityOptions = [
  { value: "", label: "All products" },
  { value: "true", label: "In stock" },
  { value: "false", label: "Out of stock" },
];

export default function AvailabilityOptions({
  inStock = "",
  setInStock,
  mobile = false,
}) {
  return (
    <div className={mobile ? "grid grid-cols-1 gap-2" : "space-y-1"}>
      {availabilityOptions.map((option) => {
        const selected = String(inStock) === option.value;

        return (
          <button
            key={option.value || "all"}
            type="button"
            aria-pressed={selected}
            onClick={() => setInStock?.(option.value)}
            className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
              selected
                ? "border-[#0755E9]/20 bg-[#EFF6FF] text-[#082B70]"
                : mobile
                  ? "border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#0755E9]/40"
                  : "border-transparent text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#101828]"
            }`}
          >
            <span
              className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                selected
                  ? "border-[#0755E9] bg-[#0755E9] text-white"
                  : "border-[#CBD5E1] bg-white"
              }`}
              aria-hidden="true"
            >
              {selected ? <Check size={10} strokeWidth={3} /> : <Circle size={6} fill="currentColor" />}
            </span>
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
