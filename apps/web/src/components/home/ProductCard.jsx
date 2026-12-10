"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Eye,
  Heart,
  Loader2,
  Package,
  ShoppingBag,
  Star,
  X,
} from "lucide-react";

import DynamicImage from "@/components/common/DynamicImage";
import formatPrice from "@/utils/formatPrice";
import { BRAND_NAME } from "@/config/brand";

export default function ProductCard({
  product,
  onAddToCart,
  onWishlistToggle,
  showWishlist = true,
  isWishlisted = false,
  addingToCart = false,
  wishlistIsMutating = false,
}) {
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  useEffect(() => {
    if (!quickViewOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setQuickViewOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [quickViewOpen]);

  if (!product) return null;

  const imageUrl =
    product.thumbnail?.url || product.images?.[0]?.url || "";

  const activeVariants = Array.isArray(product.variants)
    ? product.variants.filter((v) => v?.isActive !== false)
    : [];

  const defaultVariant =
    activeVariants.find((v) => v.isDefault) || activeVariants[0] || null;

  const price =
    defaultVariant?.sellingPrice ?? product.basePrice ?? 0;

  const mrp = defaultVariant?.mrp ?? 0;

  const discount =
    mrp > price && mrp > 0
      ? Math.round(((mrp - price) / mrp) * 100)
      : 0;

  const stock = Number(
    defaultVariant?.stock ??
      product.totalStock ??
      product.stock ??
      0
  );
  const inStock = stock > 0;

  const reviewCount = Number(
    product.ratings?.count ?? product.rating?.count ?? 0
  );
  const ratingValue = Number(
    product.ratings?.average ?? product.rating?.average ?? 0
  );
  const hasRealRating = reviewCount > 0 && ratingValue > 0;

  const productHref = `/products/${product.slug}`;

  return (
    <>
      <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-[22px] border border-[#E2E8F0] bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#0755E9]/35 hover:shadow-[0_18px_44px_rgba(8,43,112,0.10)]">
        {/* Studio Image Panel */}
        <div className="relative w-full overflow-hidden border-b border-[#E8EEF6] bg-[linear-gradient(145deg,#F8FBFF,#EFF6FF)]">
          <Link
            href={productHref}
            aria-label={`View ${product.name}`}
            className="flex aspect-[4/3.6] items-center justify-center p-1 sm:p-1.5"
          >
            {imageUrl ? (
              <DynamicImage
                src={imageUrl}
                alt={product.name}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.07]"
              />
            ) : (
              <Package
                size={44}
                strokeWidth={1.2}
                className="text-slate-300"
              />
            )}
          </Link>

          {/* Top-left Badges */}
          <div className="absolute left-3 top-3 z-10 flex flex-col items-start gap-1.5 sm:left-3.5 sm:top-3.5">
            {discount > 0 && (
              <span className="rounded-full bg-[#0755E9] px-2.5 py-1 text-[10px] font-bold tracking-wide text-white shadow-sm tabular-nums">
                {discount}% OFF
              </span>
            )}
            {product.isNewArrival && discount === 0 && (
              <span className="rounded-full bg-[#082B70] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
                New
              </span>
            )}
          </div>

          {/* Top-right Wishlist & Quick View */}
          <div className="absolute right-3 top-3 z-10 flex flex-col gap-1.5 sm:right-3.5 sm:top-3.5">
            {showWishlist && (
              <button
                type="button"
                onClick={() => onWishlistToggle?.(product)}
                disabled={wishlistIsMutating}
                aria-label={
                  isWishlisted ? "Remove from wishlist" : "Add to wishlist"
                }
                aria-pressed={isWishlisted}
                className={`flex h-9 w-9 items-center justify-center rounded-full border shadow-sm backdrop-blur transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${
                  isWishlisted
                    ? "border-red-100 bg-red-50 text-red-500"
                    : "border-[#E2E8F0] bg-white/95 text-[#64748B] hover:border-red-200 hover:bg-red-50 hover:text-red-500"
                }`}
              >
                {wishlistIsMutating ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Heart
                    size={15}
                    strokeWidth={1.9}
                    fill={isWishlisted ? "currentColor" : "none"}
                  />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setQuickViewOpen(true)}
              aria-label={`Quick view ${product.name}`}
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-[#E2E8F0] bg-white/95 text-[#64748B] opacity-0 shadow-sm backdrop-blur transition-all duration-200 hover:border-[#0755E9]/40 hover:bg-[#EFF6FF] hover:text-[#0755E9] group-hover:opacity-100 sm:flex"
            >
              <Eye size={15} strokeWidth={1.9} />
            </button>
          </div>

          {/* Out of Stock Overlay */}
          {!inStock && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-white/75 backdrop-blur-[1px]">
              <span className="rounded-lg bg-[#101828] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white">
                Out of Stock
              </span>
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="flex min-w-0 flex-1 flex-col p-3.5 sm:p-4">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="truncate text-[10px] font-bold uppercase tracking-[0.15em] text-[#0755E9]">
              {product.brand || BRAND_NAME}
            </span>

            {hasRealRating && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFF8E6] px-2 py-0.5 text-[10px] font-bold text-[#101828] tabular-nums">
                <Star size={11} fill="#FBBF24" stroke="#FBBF24" />
                {ratingValue.toFixed(1)}
                <span className="font-medium text-[#64748B]">
                  ({reviewCount})
                </span>
              </span>
            )}
          </div>

          <Link href={productHref}>
            <h3 className="line-clamp-2 min-h-[40px] text-[13px] font-semibold leading-[1.5] text-[#101828] transition-colors group-hover:text-[#0755E9] sm:min-h-[42px] sm:text-sm">
              {product.name}
            </h3>
          </Link>

          {/* Price + Stock */}
          <div className="mt-auto pt-3">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="text-lg font-bold tracking-tight text-[#101828] tabular-nums sm:text-xl">
                {formatPrice(price)}
              </span>

              {mrp > price && (
                <span className="text-[11px] font-medium text-[#64748B] line-through tabular-nums sm:text-xs">
                  {formatPrice(mrp)}
                </span>
              )}
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                    inStock ? "bg-[#16A34A]" : "bg-[#DC2626]"
                  }`}
                />
                <span
                  className={`text-[10px] font-semibold sm:text-[11px] ${
                    inStock ? "text-[#16A34A]" : "text-[#DC2626]"
                  }`}
                >
                  {inStock ? "In Stock" : "Out of Stock"}
                </span>
              </div>

              {discount > 0 && (
                <span className="text-[10px] font-semibold text-emerald-600 tabular-nums sm:text-[11px]">
                  Save {formatPrice(mrp - price)}
                </span>
              )}
            </div>
          </div>

          {/* Add to Cart Button */}
          <button
            type="button"
            onClick={() => onAddToCart?.(product, defaultVariant)}
            disabled={!inStock || addingToCart}
            aria-label={
              addingToCart
                ? "Adding to cart"
                : `Add ${product.name} to cart`
            }
            className="mt-3.5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#101828] px-3 text-xs font-bold text-white transition-all duration-200 hover:bg-[#0755E9] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 disabled:shadow-none sm:h-11"
          >
            {addingToCart ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Adding...
              </>
            ) : (
              <>
                <ShoppingBag size={14} strokeWidth={2} />
                {inStock ? "Add to Cart" : "Out of Stock"}
              </>
            )}
          </button>
        </div>
      </article>

      {quickViewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Quick view ${product.name}`}
          onClick={() => setQuickViewOpen(false)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#082B70]/55 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative grid w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl sm:grid-cols-2"
          >
            <button
              type="button"
              onClick={() => setQuickViewOpen(false)}
              aria-label="Close quick view"
              className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#64748B] transition hover:border-[#0755E9] hover:text-[#0755E9]"
            >
              <X size={16} />
            </button>

            <div className="flex aspect-square items-center justify-center bg-[#F8FAFC] p-6">
              {imageUrl ? (
                <DynamicImage
                  src={imageUrl}
                  alt={product.name}
                  className="h-full w-full object-contain"
                />
              ) : (
                <Package size={56} className="text-slate-300" />
              )}
            </div>

            <div className="flex flex-col justify-between p-6">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0755E9]">
                  {product.brand || BRAND_NAME}
                </span>
                <h3 className="mt-1.5 text-lg font-bold leading-snug text-[#101828]">
                  {product.name}
                </h3>

                {hasRealRating && (
                  <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#FFF8E6] px-2.5 py-1 text-xs font-bold text-[#101828]">
                    <Star size={12} fill="#FBBF24" stroke="#FBBF24" />
                    {ratingValue.toFixed(1)}
                    <span className="font-medium text-[#64748B]">
                      ({reviewCount})
                    </span>
                  </div>
                )}

                {product.shortDescription && (
                  <p className="mt-3 line-clamp-3 text-xs leading-5 text-[#64748B]">
                    {product.shortDescription}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-baseline gap-2">
                  <span className="text-2xl font-extrabold text-[#101828] tabular-nums">
                    {formatPrice(price)}
                  </span>
                  {mrp > price && (
                    <span className="text-sm text-[#64748B] line-through tabular-nums">
                      {formatPrice(mrp)}
                    </span>
                  )}
                  {discount > 0 && (
                    <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-bold text-[#0755E9]">
                      {discount}% OFF
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onAddToCart?.(product, defaultVariant);
                    setQuickViewOpen(false);
                  }}
                  disabled={!inStock || addingToCart}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0755E9] px-4 text-sm font-bold text-white transition hover:bg-[#0645C4] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                >
                  <ShoppingBag size={16} />
                  {inStock ? "Add to Cart" : "Out of Stock"}
                </button>

                <Link
                  href={productHref}
                  onClick={() => setQuickViewOpen(false)}
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 text-xs font-bold text-[#101828] transition hover:border-[#0755E9] hover:text-[#0755E9]"
                >
                  View Full Details
                  <ArrowUpRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
