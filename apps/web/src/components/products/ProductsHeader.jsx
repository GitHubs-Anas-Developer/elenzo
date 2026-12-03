"use client";

export default function ProductsHeader({
  total = 0,
  title = "All Products",
  description = "",
  isSearch = false,
  discoveredCategories = [],
  onSelectDiscoveredCategory,
}) {
  const safeTotal = Number.isFinite(Number(total))
    ? Math.max(0, Number(total))
    : 0;

  return (
    <header className="mb-5 border-b border-[#E2E8F0] bg-white pb-5 sm:mb-6 sm:pb-6">
      <div className="min-w-0">
        <h1 className="break-words text-[26px] font-bold leading-tight tracking-[-0.035em] text-[#101828] sm:text-3xl">
          {title}
        </h1>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <p className="font-semibold text-[#0755E9]">
            {safeTotal.toLocaleString("en-IN")}{" "}
            {safeTotal === 1 ? "product" : "products"}
          </p>
          {description && (
            <>
              <span className="text-slate-300" aria-hidden="true">
                |
              </span>
              <p className="min-w-0 text-[#64748B]">{description}</p>
            </>
          )}
        </div>
      </div>

      {isSearch && discoveredCategories.length > 0 && (
        <div className="mt-4 flex min-w-0 flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#667085]">
            Related categories
          </span>
          {discoveredCategories.map((category) => (
            <button
              key={category._id}
              type="button"
              onClick={() => onSelectDiscoveredCategory?.(category._id)}
              className="rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-medium text-[#344054] transition hover:border-[#0755E9]/40 hover:bg-[#EFF6FF] hover:text-[#0755E9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0755E9]"
            >
              {category.name}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
