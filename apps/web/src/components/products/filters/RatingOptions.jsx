"use client";

import { Star } from "lucide-react";

const ratings = ["4", "3", "2"];

export default function RatingOptions({
  minRating = "",
  setMinRating,
  mobile = false,
}) {
  return (
    <div className={mobile ? "grid grid-cols-3 gap-2" : "space-y-1"}>
      {ratings.map((rating) => {
        const selected = String(minRating) === rating;

        return (
          <button
            key={rating}
            type="button"
            aria-pressed={selected}
            onClick={() => setMinRating?.(selected ? "" : rating)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              selected
                ? "border-[#0755E9] bg-[#EFF6FF] text-[#082B70]"
                : mobile
                  ? "border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#0755E9]/40"
                  : "border-transparent text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#101828]"
            }`}
          >
            <Star
              size={13}
              fill="currentColor"
              className="text-amber-400"
              aria-hidden="true"
            />
            <span>{rating}+ stars</span>
          </button>
        );
      })}
    </div>
  );
}
