"use client";

import { useMemo } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  FileText,
  SlidersHorizontal,
  Sparkles,
  Truck,
  MessageSquareText,
  CheckCircle2,
  ShieldCheck,
  RotateCcw,
} from "lucide-react";

import ProductDescription from "./ProductDescription";
import ProductSpecifications from "./ProductSpecifications";
import ReviewSection from "@/components/reviews/ReviewSection";

export default function ProductDetailTabs({
  product,
  specifications = [],
  activeTab,
  setActiveTab,
  isAuthenticated,
  onRequireLogin,
}) {
  const shouldReduceMotion = useReducedMotion();
  const hasDescription =
    typeof product?.description === "string" && product.description.trim() !== "";

  const validSpecs = useMemo(
    () =>
      (Array.isArray(specifications) ? specifications : []).filter((item) => {
        const [k, v] = Array.isArray(item) ? item : [item?.key, item?.value];
        return k != null && v != null && String(k).trim() !== "" && String(v).trim() !== "";
      }),
    [specifications]
  );

  const specGroupsCount =
    Array.isArray(product?.specificationGroups) && product.specificationGroups.length > 0
      ? product.specificationGroups.reduce(
          (sum, group) =>
            sum +
            (Array.isArray(group?.items)
              ? group.items.filter((i) => i?.name?.trim() && i?.value?.trim()).length
              : 0),
          0,
        )
      : validSpecs.length;

  const boxContents = Array.isArray(product?.boxContents)
    ? product.boxContents.filter((item) => typeof item === "string" && item.trim())
    : [];

  const features = Array.isArray(product?.features)
    ? product.features.filter((feature) => typeof feature === "string" && feature.trim())
    : [];

  const reviewCount = Number(
    product?.ratings?.count ?? product?.rating?.count ?? 0
  );

  const tabs = useMemo(() => {
    const list = [];
    if (hasDescription) {
      list.push({ id: "description", label: "Description", icon: FileText });
    }
    if (specGroupsCount > 0) {
      list.push({
        id: "specifications",
        label: `Specifications (${specGroupsCount})`,
        icon: SlidersHorizontal,
      });
    }
    if (features.length > 0) {
      list.push({ id: "features", label: "Features", icon: Sparkles });
    }
    list.push({
      id: "reviews",
      label: reviewCount > 0 ? `Reviews (${reviewCount})` : "Reviews",
      icon: MessageSquareText,
    });
    if (
      product?.returnEligible !== undefined ||
      product?.isFreeShipping ||
      product?.weight ||
      product?.length ||
      product?.warranty ||
      product?.returnPolicy ||
      product?.shippingInfo
    ) {
      list.push({ id: "shipping", label: "Shipping & Returns", icon: Truck });
    }
    return list;
  }, [hasDescription, specGroupsCount, features.length, reviewCount, product]);

  const resolvedTab = tabs.some((t) => t.id === activeTab)
    ? activeTab
    : tabs[0]?.id || "reviews";

  return (
    <section
      id="reviews-section"
      aria-label="Detailed product information"
      className="mt-12 border-t border-[#E2E8F0] pt-8 sm:mt-14 sm:pt-10"
    >
      {/* Scrollable Tab Header */}
      <div
        role="tablist"
        aria-label="Product sections"
        className="flex items-center gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2.5"
      >
        {tabs.map(({ id, label, icon: Icon }) => {
          const isActive = resolvedTab === id;

          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`panel-${id}`}
              id={`tab-${id}`}
              onClick={() => setActiveTab?.(id)}
              className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border px-4 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0755E9] focus-visible:ring-offset-2 sm:text-sm ${
                isActive
                  ? "border-[#0755E9] bg-[#0755E9] text-white shadow-xs"
                  : "border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#0755E9]/40 hover:bg-[#EFF6FF] hover:text-[#0755E9]"
              }`}
            >
              <Icon size={15} aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content Panel */}
      <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={resolvedTab}
        className="mt-5"
        initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
      >
        {resolvedTab === "description" && hasDescription && (
          <div
            role="tabpanel"
            id="panel-description"
            aria-labelledby="tab-description"
            className="space-y-4"
          >
            <ProductDescription description={product.description} embedded />

            {(boxContents.length > 0 || product?.manufacturer || product?.countryOfOrigin) && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {boxContents.length > 0 && (
                  <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#082B70]">
                      What&apos;s in the Box
                    </h3>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {boxContents.map((item, idx) => (
                        <li
                          key={`box-${idx}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#101828]"
                        >
                          <CheckCircle2 size={13} className="text-[#0755E9]" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {(product?.manufacturer || product?.countryOfOrigin) && (
                  <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#082B70]">
                      Manufacturer &amp; Origin
                    </h3>
                    <dl className="mt-3 space-y-2 text-xs sm:text-sm">
                      {product?.manufacturer && (
                        <div className="flex flex-wrap justify-between gap-2 border-b border-[#F1F5F9] pb-2">
                          <dt className="font-semibold text-[#64748B]">Manufacturer</dt>
                          <dd className="font-semibold text-[#101828]">{product.manufacturer}</dd>
                        </div>
                      )}
                      {product?.countryOfOrigin && (
                        <div className="flex flex-wrap justify-between gap-2">
                          <dt className="font-semibold text-[#64748B]">Country of Origin</dt>
                          <dd className="font-semibold text-[#101828]">{product.countryOfOrigin}</dd>
                        </div>
                      )}
                    </dl>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {resolvedTab === "specifications" && specGroupsCount > 0 && (
          <div
            role="tabpanel"
            id="panel-specifications"
            aria-labelledby="tab-specifications"
          >
            <ProductSpecifications
              specificationGroups={product?.specificationGroups}
              specifications={validSpecs}
              embedded
            />
          </div>
        )}

        {resolvedTab === "features" && features.length > 0 && (
          <div
            role="tabpanel"
            id="panel-features"
            aria-labelledby="tab-features"
            className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 sm:p-6"
          >
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {features.map((feature, index) => (
                <li
                  key={`feature-${index}`}
                  className="flex items-start gap-2.5 text-sm text-[#101828]"
                >
                  <CheckCircle2
                    size={16}
                    className="mt-1 shrink-0 text-[#0755E9]"
                    aria-hidden="true"
                  />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {resolvedTab === "reviews" && (
          <div
            role="tabpanel"
            id="panel-reviews"
            aria-labelledby="tab-reviews"
          >
            <ReviewSection
              productId={product?._id}
              isAuthenticated={isAuthenticated}
              onRequireLogin={onRequireLogin}
            />
          </div>
        )}

        {resolvedTab === "shipping" && (
          <div
            role="tabpanel"
            id="panel-shipping"
            aria-labelledby="tab-shipping"
            className="grid grid-cols-1 gap-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 sm:grid-cols-3 sm:p-6"
          >
            {(product?.isFreeShipping || product?.shippingInfo || product?.weight || product?.length || product?.width || product?.height) && <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#0755E9]">
                <Truck size={18} aria-hidden="true" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-[#101828]">
                {product?.isFreeShipping ? "Free Shipping" : "Shipping Information"}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                {product?.shippingInfo ? `${product.shippingInfo} ` : ""}
                {product?.weight ? `Weight: ${product.weight} ${product.weightUnit || "g"}. ` : ""}
                {product?.length || product?.width || product?.height
                  ? `Dimensions: ${[product.length, product.width, product.height].filter((value) => value != null).join(" × ")} ${product.dimensionUnit || "cm"}.`
                  : !product?.shippingInfo
                    ? "Delivery availability is confirmed during checkout."
                    : ""}
              </p>
            </div>}

            {(product?.returnEligible !== undefined || product?.returnPolicy) && <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#0755E9]">
                <RotateCcw size={18} aria-hidden="true" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-[#101828]">
                Return &amp; Support Policy
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                {product?.returnPolicy
                  ? product.returnPolicy
                  : product.returnEligible
                    ? "This product is eligible for returns subject to the return policy shown at checkout."
                    : "This product is not eligible for returns."}
              </p>
            </div>}

            {product?.warranty && <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#0755E9]">
                <ShieldCheck size={18} aria-hidden="true" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-[#101828]">
                Warranty
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                {product.warranty}
              </p>
            </div>}
          </div>
        )}
      </motion.div>
      </AnimatePresence>
    </section>
  );
}
