"use client";

import { Star, BadgeCheck, Tag, CheckCircle2, AlertCircle } from "lucide-react";
import { BRAND_NAME } from "@/config/brand";
import { getHighlightIconComponent } from "@/components/products/productHighlightIcons";

function formatPrice(price) {
  return `₹${Number(price || 0).toLocaleString("en-IN")}`;
}

export default function ProductInfo({
  product,
  selectedVariant,
  sellingPrice = 0,
  mrp = 0,
  discount = 0,
  stock = 0,
  canPurchase = false,
  onReviewsClick,
}) {
  const rating = Number(
    product?.ratings?.average ?? product?.rating?.average ?? 0
  );
  const reviewCount = Number(
    product?.ratings?.count ?? product?.rating?.count ?? 0
  );

  const currentPrice = Number(sellingPrice || 0);
  const originalPrice = Number(mrp || 0);
  const savings = Math.max(0, originalPrice - currentPrice);
  const hasDiscount = originalPrice > currentPrice && originalPrice > 0;
  const hasRating = rating > 0 && reviewCount > 0;

  const isLowStock = canPurchase && stock > 0 && stock <= 5;

  return (
    <section className="w-full" aria-label="Product summary">
      {/* Brand, Category & Genuine Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#0755E9]">
            {product?.brand || BRAND_NAME}
          </span>

          {product?.category?.name && (
            <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#64748B]">
              {product.category.name}
            </span>
          )}
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#082B70]">
          <BadgeCheck size={15} className="text-[#0755E9]" aria-hidden="true" />
          <span>Genuine {BRAND_NAME} Product</span>
        </span>
      </div>

      {/* Product Title */}
      <h1 className="mt-3 text-[1.65rem] font-bold leading-[1.2] tracking-[-0.025em] text-[#101828] sm:text-3xl">
        {product?.name || "Product Name"}
      </h1>

      {/* Short Description (only when provided) */}
      {product?.shortDescription && (
        <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
          {product.shortDescription}
        </p>
      )}

      {/* Rating, Reviews Anchor & SKU */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        {hasRating ? (
          <a
            href="#reviews-section"
            onClick={onReviewsClick}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 transition hover:border-[#0755E9]/40"
          >
            <span className="inline-flex items-center gap-1 text-amber-500">
              <Star size={14} fill="currentColor" aria-hidden="true" />
              <span className="text-xs font-bold text-[#101828] tabular-nums">
                {rating.toFixed(1)}
              </span>
            </span>

            <span className="h-3 w-px bg-[#E2E8F0]" />

            <span className="text-xs font-medium text-[#64748B] tabular-nums">
              {reviewCount.toLocaleString("en-IN")}{" "}
              {reviewCount === 1 ? "Review" : "Reviews"}
            </span>
          </a>
        ) : (
          <a
            href="#reviews-section"
            onClick={onReviewsClick}
            className="text-xs font-semibold text-[#0755E9] hover:text-[#082B70] hover:underline"
          >
            Be the first to review
          </a>
        )}

        {selectedVariant?.sku && (
          <span className="text-xs text-[#64748B]">
            SKU:{" "}
            <span className="font-semibold text-[#101828]">
              {selectedVariant.sku}
            </span>
          </span>
        )}
      </div>

      {/* Pricing & Stock Card */}
      <div className="mt-5 rounded-2xl border border-[#E2E8F0] bg-gradient-to-br from-white to-[#F8FAFC] p-4 shadow-[0_8px_24px_rgba(16,24,40,0.04)] sm:p-5">
        {selectedVariant ? (
          <>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
              <span className="text-[2rem] font-extrabold tracking-[-0.035em] text-[#101828] tabular-nums sm:text-[36px]">
                {formatPrice(currentPrice)}
              </span>

              {hasDiscount && (
                <span className="text-base font-medium text-slate-400 line-through tabular-nums sm:text-lg">
                  {formatPrice(originalPrice)}
                </span>
              )}

              {discount > 0 && (
                <span className="inline-flex items-center rounded-lg border border-[#D7E7FF] bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-bold text-[#0755E9]">
                  {discount}% OFF
                </span>
              )}
            </div>

            {savings > 0 && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#082B70] tabular-nums sm:text-sm">
                <Tag size={14} aria-hidden="true" />
                <span>You save {formatPrice(savings)}</span>
              </p>
            )}
            {product?.warranty && (
              <p className="mt-2 text-xs font-medium text-[#475569]">
                Warranty: {product.warranty}
              </p>
            )}

            <div className="mt-3.5 border-t border-[#E2E8F0] pt-3">
              {canPurchase ? (
                <p
                  className={`inline-flex items-center gap-1.5 text-xs font-bold sm:text-sm ${
                    isLowStock ? "text-amber-700" : "text-emerald-700"
                  }`}
                >
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <span>
                    {isLowStock
                      ? `In Stock · Only ${stock} left`
                      : `In Stock · ${stock} available`}
                  </span>
                </p>
              ) : (
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 sm:text-sm">
                  <AlertCircle size={15} aria-hidden="true" />
                  <span>Currently Out of Stock</span>
                </p>
              )}
            </div>
          </>
        ) : (
          <p className="text-sm font-semibold text-red-600">
            No active variants available for this product.
          </p>
        )}
      </div>

      {/* Product Highlights (Amazon/Flipkart-style key selling points) */}
      {Array.isArray(product?.highlights) && product.highlights.length > 0 && (
        <div className="mt-5 rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
          <h2 className="text-xs font-bold uppercase tracking-[0.1em] text-[#082B70]">
            Key Highlights
          </h2>
          <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {product.highlights
              .filter((item) => item?.text?.trim())
              .map((item, idx) => {
                const IconComp = getHighlightIconComponent(item.icon);
                return (
                  <li
                    key={`highlight-${idx}`}
                    className="flex items-start gap-2.5 rounded-xl bg-[#F8FAFC] px-3 py-2 text-xs font-medium leading-relaxed text-[#101828] sm:text-sm"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#EFF6FF] text-[#0755E9]">
                      <IconComp size={13} aria-hidden="true" />
                    </span>
                    <span>{item.text}</span>
                  </li>
                );
              })}
          </ul>
        </div>
      )}
    </section>
  );
}