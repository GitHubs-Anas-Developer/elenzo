"use client";

import { LayoutGrid, List } from "lucide-react";

export default function ProductViewToggle({
  viewMode = "grid",
  setViewMode,
}) {
  const buttonClass = (active) =>
    `flex h-[30px] w-8 items-center justify-center rounded-[7px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0755E9] ${
      active
        ? "bg-[#0755E9] text-white shadow-xs"
        : "text-[#64748B] hover:bg-white hover:text-[#101828]"
    }`;

  return (
    <div
      className="inline-flex h-10 shrink-0 items-center gap-1 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-1"
      role="group"
      aria-label="Product display mode"
    >
      <button
        type="button"
        onClick={() => setViewMode?.("grid")}
        aria-label="Grid view"
        aria-pressed={viewMode === "grid"}
        className={buttonClass(viewMode === "grid")}
      >
        <LayoutGrid size={16} />
      </button>

      <button
        type="button"
        onClick={() => setViewMode?.("list")}
        aria-label="List view"
        aria-pressed={viewMode === "list"}
        className={buttonClass(viewMode === "list")}
      >
        <List size={17} />
      </button>
    </div>
  );
}
