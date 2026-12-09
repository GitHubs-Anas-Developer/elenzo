"use client";

import { SlidersHorizontal } from "lucide-react";

export default function ProductSpecifications({
  specificationGroups = [],
  specifications = [],
  embedded = false,
}) {
  const normalizedGroups = Array.isArray(specificationGroups)
    ? specificationGroups
        .map((group) => ({
          groupName: String(group?.groupName || "").trim(),
          items: Array.isArray(group?.items)
            ? group.items.filter(
                (item) =>
                  String(item?.name || "").trim() !== "" &&
                  String(item?.value || "").trim() !== "",
              )
            : [],
        }))
        .filter((group) => group.groupName !== "" && group.items.length > 0)
    : [];

  const legacySpecs = Array.isArray(specifications)
    ? specifications.filter((item) => {
        const [key, value] = Array.isArray(item)
          ? item
          : [item?.key, item?.value];
        return (
          key != null &&
          value != null &&
          String(key).trim() !== "" &&
          String(value).trim() !== ""
        );
      })
    : [];

  const groupsToRender =
    normalizedGroups.length > 0
      ? normalizedGroups
      : legacySpecs.length > 0
        ? [
            {
              groupName: "General Specifications",
              items: legacySpecs.map((item) => {
                const [key, value] = Array.isArray(item)
                  ? item
                  : [item?.key, item?.value];
                return { name: String(key), value: String(value) };
              }),
            },
          ]
        : [];

  if (groupsToRender.length === 0) {
    return null;
  }

  const content = (
    <div className="space-y-4">
      {groupsToRender.map((group, groupIndex) => (
        <div
          key={`${group.groupName}-${groupIndex}`}
          className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white"
        >
          <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 sm:px-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#082B70] sm:text-sm">
              {group.groupName}
            </h3>
          </div>

          <div className="divide-y divide-[#E2E8F0]">
            {group.items.map((item, index) => (
              <div
                key={`${item.name}-${index}`}
                className={`grid grid-cols-1 gap-1 px-4 py-3.5 transition-colors hover:bg-[#EFF6FF]/40 sm:grid-cols-3 sm:gap-4 sm:px-5 ${
                  index % 2 === 0 ? "bg-white" : "bg-[#F8FAFC]/70"
                }`}
              >
                <span className="text-xs font-semibold text-[#64748B] sm:text-sm sm:text-[#475569]">
                  {item.name}
                </span>

                <span className="text-sm font-medium leading-6 text-[#101828] sm:col-span-2">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <section aria-labelledby="product-specifications-heading">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#0755E9]">
          <SlidersHorizontal size={20} strokeWidth={1.8} />
        </div>

        <div>
          <h2
            id="product-specifications-heading"
            className="text-lg font-bold tracking-tight text-[#101828] sm:text-xl"
          >
            Technical Specifications
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Detailed hardware &amp; configuration overview
          </p>
        </div>
      </div>

      {content}
    </section>
  );
}
