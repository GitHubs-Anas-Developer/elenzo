"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Quote, Star } from "lucide-react";

import reviewService from "@/services/reviewService";

export default function CustomerTestimonials({ products = [] }) {
  const [loadedReviewSet, setLoadedReviewSet] = useState({
    productKey: "",
    reviews: [],
  });
  const reviewProducts = useMemo(
    () =>
      products
        .filter(
          (product) =>
            product?._id &&
            product?.slug &&
            Number(product.ratings?.count ?? product.rating?.count ?? 0) > 0,
        )
        .slice(0, 4),
    [products],
  );
  const productKey = reviewProducts.map((product) => product._id).join("|");
  const reviews =
    loadedReviewSet.productKey === productKey ? loadedReviewSet.reviews : [];

  useEffect(() => {
    let isCurrent = true;

    if (!reviewProducts.length) {
      return () => {
        isCurrent = false;
      };
    }

    Promise.allSettled(
      reviewProducts.map((product) =>
        reviewService.getProductReviews(product._id, {
          limit: 4,
          sort: "newest",
        }),
      ),
    ).then((results) => {
      if (!isCurrent) return;

      const realReviews = results.flatMap((result, index) => {
        if (result.status !== "fulfilled") return [];
        const product = reviewProducts[index];
        const productReviews = result.value?.data?.reviews;

        if (!Array.isArray(productReviews)) return [];

        return productReviews
          .filter(
            (review) =>
              typeof review?.comment === "string" &&
              review.comment.trim().length > 0 &&
              Number(review.rating) >= 1 &&
              Number(review.rating) <= 5,
          )
          .map((review) => ({ ...review, product }));
      });

      realReviews.sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
      );
      setLoadedReviewSet({
        productKey,
        reviews: realReviews.slice(0, 3),
      });
    });

    return () => {
      isCurrent = false;
    };
  }, [productKey, reviewProducts]);

  if (reviews.length === 0) return null;

  return (
    <section aria-labelledby="customer-stories-heading" className="w-full">
      <div className="mb-6 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#0755E9] sm:text-[11px]">
            Words from our community
          </span>
          <h2
            id="customer-stories-heading"
            className="mt-2 text-2xl font-bold tracking-[-0.04em] text-[#101828] sm:text-3xl"
          >
            Real customer reviews
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#64748B] sm:text-[15px]">
            Recent feedback on products available at ELENZO.
          </p>
        </div>
        <Link
          href="/products"
          className="inline-flex h-10 w-fit items-center gap-2 rounded-full border border-[#dce5f2] bg-white px-4 text-xs font-bold text-[#101828] transition hover:border-[#0755E9] hover:text-[#0755E9] sm:text-sm"
        >
          Explore products
          <ArrowUpRight size={15} />
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {reviews.map((review) => {
          const customerName =
            typeof review.user?.name === "string" && review.user.name.trim()
              ? review.user.name.trim()
              : review.isVerifiedPurchase
                ? "Verified customer"
                : "ELENZO customer";

          return (
            <article
              key={review._id}
              className="flex h-full flex-col rounded-[24px] border border-[#e5ebf3] bg-white p-5 shadow-[0_8px_30px_rgba(16,24,40,0.035)] sm:p-6"
            >
              <div className="flex items-center justify-between">
                <div
                  className="flex items-center gap-1 text-amber-400"
                  aria-label={`${review.rating} out of 5 stars`}
                >
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Star
                      key={index}
                      size={14}
                      fill={index < Number(review.rating) ? "currentColor" : "none"}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <Quote size={20} className="text-[#dce8fa]" aria-hidden="true" />
              </div>

              {review.title && (
                <h3 className="mt-4 line-clamp-1 text-sm font-bold text-[#101828]">
                  {review.title}
                </h3>
              )}
              <p className="mt-2 line-clamp-4 flex-1 text-sm leading-6 text-[#59677b]">
                “{review.comment}”
              </p>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#edf1f6] pt-4">
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#101828]">
                    {customerName}
                  </p>
                  <p className="mt-1 truncate text-[11px] text-[#7b8799]">
                    {review.product.name}
                  </p>
                </div>
                <Link
                  href={`/products/${review.product.slug}`}
                  aria-label={`View ${review.product.name}`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f1f6ff] text-[#0755E9] transition hover:bg-[#0755E9] hover:text-white"
                >
                  <ArrowUpRight size={16} />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
