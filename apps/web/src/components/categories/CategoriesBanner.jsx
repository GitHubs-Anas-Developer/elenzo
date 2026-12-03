"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { ArrowRight } from "lucide-react";

import { fetchCategories } from "@/store/thunks/categoryThunks";

export default function CategoriesBanner() {
  const dispatch = useDispatch();
  const categories = useSelector((state) => state.categories?.categories || []);
  const loading = useSelector((state) => state.categories?.loading ?? false);
  const error = useSelector((state) => state.categories?.error || "");

  useEffect(() => {
    if (!categories.length && !loading && !error) {
      dispatch(fetchCategories());
    }
  }, [dispatch, categories.length, loading, error]);

  const parentCount = (Array.isArray(categories) ? categories : []).filter(
    (category) =>
      category?._id &&
      category.isActive !== false &&
      !category.parentCategory
  ).length;

  return (
    <section
      aria-labelledby="categories-hero-heading"
      className="relative mb-7 overflow-hidden rounded-2xl border border-[#DCE7F5] bg-gradient-to-r from-[#EFF6FF] via-white to-[#F8FBFF] shadow-[0_8px_24px_rgba(8,43,112,0.07)] sm:mb-8"
    >
      <div className="grid min-h-[310px] grid-cols-1 items-center md:min-h-[260px] md:grid-cols-[1fr_0.95fr]">
        <div className="relative z-10 px-5 pb-0 pt-6 sm:px-8 sm:pt-8 md:py-8 lg:px-10">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0755E9]">
            ELENZO
          </p>
          <h1
            id="categories-hero-heading"
            className="mt-2 max-w-xl text-[28px] font-bold leading-tight tracking-[-0.035em] text-[#101828] sm:text-3xl lg:text-4xl"
          >
            Explore Our Categories
          </h1>
          <p className="mt-2 max-w-md text-sm leading-6 text-[#64748B] sm:text-base">
            Discover the latest gadgets and accessories, all in one place.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
            <Link
              href="/products"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#0755E9] px-5 text-sm font-semibold text-white transition hover:bg-[#0645C4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0755E9] focus-visible:ring-offset-2"
            >
              Shop Now
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <p className="text-sm font-medium text-[#475467]" aria-live="polite">
              {loading && categories.length === 0
                ? "Loading categories…"
                : `${parentCount.toLocaleString("en-IN")} ${
                    parentCount === 1 ? "category" : "categories"
                  }`}
            </p>
          </div>
        </div>

        <div className="relative mx-auto h-[168px] w-full max-w-[500px] md:h-full md:min-h-[260px]">
          <Image
            src="/brand/categories-hero-visual.svg"
            alt=""
            fill
            priority
            sizes="(max-width: 767px) 100vw, 48vw"
            className="object-contain object-center px-4 pb-1 md:px-2 md:py-3"
          />
        </div>
      </div>
    </section>
  );
}
