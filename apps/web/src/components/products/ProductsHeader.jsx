"use client";

import { Package, Sparkles, Search, Layers3, X } from "lucide-react";

export default function ProductsHeader({
  total = 0,
  title = "All Products",
  description = "Explore genuine gadgets, smart devices, and electronics curated by ELENZO.",
  eyebrow = "ELENZO Storefront",
  isSearch = false,
  isFeatured = false,
  isNewArrival = false,
  activeCategoryLabel = "",
  discoveredCategories = [],
  onClearSearch,
  onSelectDiscoveredCategory,
}) {
  const safeTotal = Number.isFinite(Number(total))
    ? Math.max(0, Number(total))
    : 0;

  const badgeLabel = isSearch
    ? "Search Results"
    : isFeatured
      ? "Featured Tech"
      : isNewArrival
        ? "Latest Releases"
        : eyebrow;

  const BadgeIcon = isSearch
    ? Search
    : isFeatured || isNewArrival
      ? Sparkles
      : Layers3;

  return (
    <header className="relative mb-6 overflow-hidden rounded-[28px] border border-[#DCE7F5] bg-gradient-to-br from-white via-white to-[#EFF6FF] px-5 py-6 shadow-[0_12px_36px_rgba(8,43,112,0.06)] sm:mb-7 sm:px-8 sm:py-8 lg:px-10 lg:py-9">
      <div className="pointer-events-none absolute -right-14 -top-20 h-56 w-56 rounded-full bg-[#0755E9]/[0.045] blur-2xl" />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#0755E9]/15 bg-white/80 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#0755E9] shadow-sm">
              <BadgeIcon size={13} aria-hidden="true" />
              <span>{badgeLabel}</span>
            </div>

            {activeCategoryLabel && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold text-[#101828]">
                <Layers3 size={12} className="text-[#0755E9]" aria-hidden="true" />
                {activeCategoryLabel}
              </span>
            )}
          </div>

          <h1 className="break-words text-[28px] font-extrabold leading-tight tracking-[-0.04em] text-[#101828] sm:text-4xl lg:text-[42px]">
            {title}
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#64748B] sm:text-base">
            {description}
          </p>

          {isSearch && discoveredCategories.length > 0 && !activeCategoryLabel && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                In Categories:
              </span>
              {discoveredCategories.map((cat) => (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => onSelectDiscoveredCategory?.(cat._id)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold text-[#101828] transition hover:border-[#0755E9]/40 hover:bg-[#EFF6FF] hover:text-[#0755E9]"
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative flex flex-wrap items-center gap-2.5 self-start sm:shrink-0 sm:self-center">
          {isSearch && onClearSearch && (
            <button
              type="button"
              onClick={onClearSearch}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-xs font-bold text-[#64748B] transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              <X size={14} aria-hidden="true" />
              Clear Search
            </button>
          )}

          <div className="flex items-center gap-3 rounded-2xl border border-[#082B70] bg-[#082B70] px-4 py-3 text-white shadow-lg shadow-[#082B70]/15">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white">
              <Package size={18} strokeWidth={2} aria-hidden="true" />
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-blue-100/75">
                {isSearch ? "Matches" : "Catalog"}
              </p>
              <p className="text-sm font-extrabold text-white tabular-nums">
                {safeTotal.toLocaleString("en-IN")}{" "}
                {safeTotal === 1 ? "Product" : "Products"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
