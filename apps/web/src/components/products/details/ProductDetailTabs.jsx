"use client";

import { useMemo } from "react";
import {
  CheckCircle2,
  FileText,
  Images,
  MessageSquareText,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Truck,
} from "lucide-react";

import DynamicImage from "@/components/common/DynamicImage";
import ProductDescription from "./ProductDescription";
import ProductSpecifications from "./ProductSpecifications";
import ReviewSection from "@/components/reviews/ReviewSection";
import { getHighlightIconComponent } from "@/components/products/productHighlightIcons";

export default function ProductDetailTabs({
  product,
  specifications = [],
  productImages = [],
  isAuthenticated,
  onRequireLogin,
}) {
  const hasDescription =
    typeof product?.description === "string" && product.description.trim() !== "";

  const highlights = Array.isArray(product?.highlights)
    ? product.highlights.filter((item) => item?.text?.trim())
    : [];

  const validSpecs = useMemo(
    () =>
      (Array.isArray(specifications) ? specifications : []).filter((item) => {
        const [k, v] = Array.isArray(item) ? item : [item?.key, item?.value];
        return (
          k != null &&
          v != null &&
          String(k).trim() !== "" &&
          String(v).trim() !== ""
        );
      }),
    [specifications],
  );

  const specGroupsCount =
    Array.isArray(product?.specificationGroups) &&
    product.specificationGroups.length > 0
      ? product.specificationGroups.reduce(
          (sum, group) =>
            sum +
            (Array.isArray(group?.items)
              ? group.items.filter((i) => i?.name?.trim() && i?.value?.trim())
                  .length
              : 0),
          0,
        )
      : validSpecs.length;

  const boxContents = Array.isArray(product?.boxContents)
    ? product.boxContents.filter((item) => typeof item === "string" && item.trim())
    : [];

  const features = Array.isArray(product?.features)
    ? product.features.filter(
        (feature) => typeof feature === "string" && feature.trim(),
      )
    : [];

  const hasShippingDetails = Boolean(
    product?.returnEligible !== undefined ||
      product?.isFreeShipping ||
      product?.weight ||
      product?.length ||
      product?.warranty ||
      product?.returnPolicy ||
      product?.shippingInfo,
  );

  const reviewCount = Number(
    product?.ratings?.count ?? product?.rating?.count ?? 0,
  );

  const navLinks = [
    hasDescription && { id: "section-overview", label: "Overview", icon: FileText },
    highlights.length > 0 && {
      id: "section-highlights",
      label: "Highlights",
      icon: Sparkles,
    },
    specGroupsCount > 0 && {
      id: "section-specifications",
      label: `Specifications (${specGroupsCount})`,
      icon: SlidersHorizontal,
    },
    features.length > 0 && {
      id: "section-features",
      label: "Features",
      icon: PackageCheck,
    },
    productImages.length > 1 && {
      id: "section-gallery-showcase",
      label: "Images",
      icon: Images,
    },
    hasShippingDetails && {
      id: "section-shipping-policy",
      label: "Shipping & Policy",
      icon: Truck,
    },
    {
      id: "reviews-section",
      label: reviewCount > 0 ? `Reviews (${reviewCount})` : "Reviews",
      icon: MessageSquareText,
    },
  ].filter(Boolean);

  return (
    <section
      aria-label="Detailed product information"
      className="mt-10 border-t border-[#E2E8F0] pt-8 sm:mt-12 sm:pt-10"
    >
      {/* Quick-Jump Section Bar */}
      <nav
        aria-label="Product detail sections"
        className="mb-8 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2.5"
      >
        {navLinks.map(({ id, label, icon: Icon }) => (
          <a
            key={id}
            href={`#${id}`}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 text-xs font-bold text-[#101828] transition hover:border-[#0755E9] hover:bg-[#EFF6FF] hover:text-[#0755E9] sm:text-sm"
          >
            <Icon size={15} className="text-[#0755E9]" aria-hidden="true" />
            <span>{label}</span>
          </a>
        ))}
      </nav>

      <div className="space-y-10">
        {/* 1. Key Highlights Feature Cards */}
        {highlights.length > 0 && (
          <section
            id="section-highlights"
            className="scroll-mt-24"
            aria-labelledby="highlights-heading"
          >
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#0755E9]">
                <Sparkles size={20} strokeWidth={1.8} />
              </div>
              <div>
                <h2
                  id="highlights-heading"
                  className="text-lg font-bold tracking-tight text-[#101828] sm:text-xl"
                >
                  Key Highlights
                </h2>
                <p className="text-xs text-[#64748B] sm:text-sm">
                  Core capabilities and standout design details
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {highlights.map((item, idx) => {
                const IconComp = getHighlightIconComponent(item.icon);
                return (
                  <div
                    key={`detail-highlight-${idx}`}
                    className="flex items-start gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 transition-colors hover:border-[#0755E9]/35 hover:bg-white"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#0755E9]">
                      <IconComp size={18} aria-hidden="true" />
                    </span>
                    <p className="text-sm font-semibold leading-relaxed text-[#101828]">
                      {item.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 2. Product Overview & In the Box */}
        {(hasDescription ||
          boxContents.length > 0 ||
          product?.manufacturer ||
          product?.countryOfOrigin) && (
          <section
            id="section-overview"
            className="scroll-mt-24"
            aria-labelledby="overview-heading"
          >
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#0755E9]">
                <FileText size={20} strokeWidth={1.8} />
              </div>
              <div>
                <h2
                  id="overview-heading"
                  className="text-lg font-bold tracking-tight text-[#101828] sm:text-xl"
                >
                  Product Overview
                </h2>
                <p className="text-xs text-[#64748B] sm:text-sm">
                  Detailed product information and package contents
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {hasDescription && (
                <ProductDescription description={product.description} embedded />
              )}

              {(boxContents.length > 0 ||
                product?.manufacturer ||
                product?.countryOfOrigin) && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {boxContents.length > 0 && (
                    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#082B70]">
                        What&apos;s in the Box
                      </h3>
                      <ul className="mt-3 space-y-2">
                        {boxContents.map((item, idx) => (
                          <li
                            key={`box-${idx}`}
                            className="flex items-center gap-2 text-sm text-[#101828]"
                          >
                            <CheckCircle2
                              size={15}
                              className="shrink-0 text-[#0755E9]"
                            />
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
                      <dl className="mt-3 space-y-2.5 text-sm">
                        {product?.manufacturer && (
                          <div className="flex justify-between gap-4 border-b border-[#F1F5F9] pb-2">
                            <dt className="text-[#64748B]">Manufacturer</dt>
                            <dd className="text-right font-semibold text-[#101828]">
                              {product.manufacturer}
                            </dd>
                          </div>
                        )}
                        {product?.countryOfOrigin && (
                          <div className="flex justify-between gap-4">
                            <dt className="text-[#64748B]">Country of Origin</dt>
                            <dd className="text-right font-semibold text-[#101828]">
                              {product.countryOfOrigin}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        )}

        {/* 3. Technical Specifications & Specification Groups */}
        {specGroupsCount > 0 && (
          <section id="section-specifications" className="scroll-mt-24">
            <ProductSpecifications
              specificationGroups={product?.specificationGroups}
              specifications={validSpecs}
            />
          </section>
        )}

        {/* 4. Product Features */}
        {features.length > 0 && (
          <section
            id="section-features"
            className="scroll-mt-24"
            aria-labelledby="features-heading"
          >
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#0755E9]">
                <PackageCheck size={20} strokeWidth={1.8} />
              </div>
              <div>
                <h2
                  id="features-heading"
                  className="text-lg font-bold tracking-tight text-[#101828] sm:text-xl"
                >
                  Product Features
                </h2>
                <p className="text-xs text-[#64748B] sm:text-sm">
                  Built-in capabilities and functional highlights
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 sm:p-6">
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {features.map((feature, index) => (
                  <li
                    key={`${feature}-${index}`}
                    className="flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-white p-3.5 text-sm leading-6 text-[#101828]"
                  >
                    <CheckCircle2
                      size={17}
                      className="mt-0.5 shrink-0 text-[#0755E9]"
                    />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* 5. Product Images Showcase */}
        {productImages.length > 1 && (
          <section
            id="section-gallery-showcase"
            className="scroll-mt-24"
            aria-labelledby="gallery-showcase-heading"
          >
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#0755E9]">
                <Images size={20} strokeWidth={1.8} />
              </div>
              <div>
                <h2
                  id="gallery-showcase-heading"
                  className="text-lg font-bold tracking-tight text-[#101828] sm:text-xl"
                >
                  Product Gallery
                </h2>
                <p className="text-xs text-[#64748B] sm:text-sm">
                  Closer look from multiple angles
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {productImages.slice(0, 8).map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-4"
                >
                  <DynamicImage
                    src={url}
                    alt={`${product?.name || "Product"} angle ${idx + 1}`}
                    loading="lazy"
                    className="h-full w-full object-contain"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 6. Shipping, Warranty & Return Policy */}
        {hasShippingDetails && (
          <section
            id="section-shipping-policy"
            className="scroll-mt-24"
            aria-labelledby="shipping-policy-heading"
          >
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#0755E9]">
                <Truck size={20} strokeWidth={1.8} />
              </div>
              <div>
                <h2
                  id="shipping-policy-heading"
                  className="text-lg font-bold tracking-tight text-[#101828] sm:text-xl"
                >
                  Shipping, Warranty &amp; Returns
                </h2>
                <p className="text-xs text-[#64748B] sm:text-sm">
                  Store policies and fulfillment details for this item
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
                <div className="flex items-center gap-2 text-[#0755E9]">
                  <Truck size={18} />
                  <h3 className="text-sm font-bold text-[#101828]">
                    Shipping &amp; Delivery
                  </h3>
                </div>
                <p className="mt-2 text-xs leading-6 text-[#64748B] sm:text-sm">
                  {product?.shippingInfo ||
                    (product?.isFreeShipping
                      ? "Eligible for Free Shipping across serviceable Indian pincodes (3–6 Days)."
                      : "Standard delivery in 3–6 Days across serviceable pincodes.")}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
                <div className="flex items-center gap-2 text-[#0755E9]">
                  <RotateCcw size={18} />
                  <h3 className="text-sm font-bold text-[#101828]">
                    Return Policy
                  </h3>
                </div>
                <p className="mt-2 text-xs leading-6 text-[#64748B] sm:text-sm">
                  {product?.returnPolicy ||
                    (product?.returnEligible === false
                      ? "This product is not eligible for return."
                      : "Eligible for 7-day return support per ELENZO store policy.")}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
                <div className="flex items-center gap-2 text-[#0755E9]">
                  <ShieldCheck size={18} />
                  <h3 className="text-sm font-bold text-[#101828]">
                    Warranty &amp; Authenticity
                  </h3>
                </div>
                <p className="mt-2 text-xs leading-6 text-[#64748B] sm:text-sm">
                  {product?.warranty
                    ? `Warranty: ${product.warranty}`
                    : "100% genuine product sourced through verified ELENZO suppliers."}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* 7. Customer Reviews */}
        <section
          id="reviews-section"
          className="scroll-mt-24"
          aria-label="Customer reviews"
        >
          <ReviewSection
            productId={product?._id}
            isAuthenticated={isAuthenticated}
            onRequireLogin={onRequireLogin}
          />
        </section>
      </div>
    </section>
  );
}
