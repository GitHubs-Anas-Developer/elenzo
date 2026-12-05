"use client";

import { useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import { useDispatch, useSelector } from "react-redux";
import { AlertCircle, LoaderCircle, Package, RefreshCw } from "lucide-react";

import { fetchCategories } from "@/store/thunks/categoryThunks";
import CategoryCard from "./CategoryCard";
import CategorySkeleton from "./CategorySkeleton";

const getParentId = (category) => {
  const parent = category?.parentCategory;
  if (!parent) return "";
  return typeof parent === "object"
    ? String(parent._id || parent.id || "")
    : String(parent);
};

export default function CategoryGrid() {
  const shouldReduceMotion = useReducedMotion();
  const dispatch = useDispatch();
  const allCategories = useSelector(
    (state) => state.categories?.categories || []
  );
  const loading = useSelector((state) => state.categories?.loading ?? false);
  const error = useSelector((state) => state.categories?.error || "");

  const parentCategories = useMemo(() => {
    const activeCategories = Array.from(
      new Map(
        (Array.isArray(allCategories) ? allCategories : [])
          .filter((category) => category?._id && category.isActive !== false)
          .map((category) => [String(category._id), category])
      ).values()
    );
    return activeCategories.filter(
      (category) => !getParentId(category)
    );
  }, [allCategories]);

  const handleRetry = () => {
    dispatch(fetchCategories());
  };

  if (loading && parentCategories.length === 0 && !error) {
    return (
      <ul
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 2xl:grid-cols-5"
        aria-label="Loading categories"
        aria-busy="true"
      >
        {Array.from({ length: 10 }).map((_, index) => (
          <li key={`cat-skel-${index}`}>
            <CategorySkeleton />
          </li>
        ))}
      </ul>
    );
  }

  if (error && parentCategories.length === 0) {
    return (
      <div
        className="flex flex-col items-center border border-red-200 bg-white px-5 py-12 text-center"
        role="alert"
      >
        <AlertCircle size={24} className="text-red-500" aria-hidden="true" />
        <h2 className="mt-3 text-base font-semibold text-[#101828]">
          Unable to load categories
        </h2>
        <p className="mt-1.5 max-w-md text-sm text-[#667085]">{error}</p>
        <button
          type="button"
          onClick={handleRetry}
          disabled={loading}
          className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-[#0755E9] px-4 text-sm font-semibold text-white transition hover:bg-[#0645C4] disabled:opacity-60"
        >
          {loading ? (
            <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw size={15} aria-hidden="true" />
          )}
          {loading ? "Retrying..." : "Try again"}
        </button>
      </div>
    );
  }

  if (!loading && parentCategories.length === 0) {
    return (
      <div className="flex flex-col items-center border border-[#E2E8F0] bg-white px-5 py-12 text-center">
        <Package size={32} className="text-slate-300" aria-hidden="true" />
        <h2 className="mt-3 text-base font-semibold text-[#101828]">
          No categories available
        </h2>
        <p className="mt-1.5 text-sm text-[#667085]">
          Categories will appear here once they are added to the catalog.
        </p>
      </div>
    );
  }

  return (
    <div className="relative" aria-busy={loading}>
      {error && (
        <div
          className="mb-4 flex items-center justify-between gap-3 border border-amber-200 bg-amber-50 px-4 py-3"
          role="status"
        >
          <p className="text-sm font-medium text-amber-800">
            Unable to refresh categories. Showing loaded categories.
          </p>
          <button
            type="button"
            onClick={handleRetry}
            disabled={loading}
            aria-label="Retry loading categories"
            className="shrink-0 rounded-md p-2 text-amber-800 hover:bg-amber-100 disabled:opacity-50"
          >
            {loading ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <RefreshCw size={16} />
            )}
          </button>
        </div>
      )}

      <motion.ul
        className="grid grid-cols-2 items-start gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 2xl:grid-cols-5"
        initial={shouldReduceMotion ? false : "hidden"}
        animate="visible"
        variants={{
          hidden: {},
          visible: { transition: { staggerChildren: 0.045 } },
        }}
      >
        {parentCategories.map((category) => {
          const categoryId = String(category._id);
          return (
            <motion.li
              key={categoryId}
              className="min-w-0"
              variants={{
                hidden: { opacity: 0, y: 10 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: shouldReduceMotion ? 0 : 0.25 },
                },
              }}
            >
              <CategoryCard
                category={category}
                href={`/categories/${categoryId}`}
                variant="catalog"
              />
            </motion.li>
          );
        })}
      </motion.ul>
    </div>
  );
}
