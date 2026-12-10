"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Package,
  Sparkles,
} from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { A11y, Autoplay, Pagination } from "swiper/modules";

import DynamicImage from "@/components/common/DynamicImage";
import { hydrateActiveBanners } from "@/store/slices/bannerSlice";
import { fetchActiveBanners } from "@/store/thunks/bannerThunks";
import formatPrice from "@/utils/formatPrice";

import "swiper/css";
import "swiper/css/pagination";

const subscribeToNothing = () => () => {};
const getMountedSnapshot = () => true;
const getServerSnapshot = () => false;

const MOBILE_IMAGE_WIDTHS = [360, 480, 640, 828, 1080];

const getImageUrl = (image) => {
  if (typeof image === "string") return image;
  return image?.url || image?.secure_url || "";
};

const getCloudinarySrcSet = (imageUrl, widths) => {
  if (
    !imageUrl?.startsWith("https://res.cloudinary.com/") ||
    !imageUrl.includes("/image/upload/")
  ) {
    return "";
  }

  return widths
    .map(
      (width) =>
        `${imageUrl.replace(
          "/image/upload/",
          `/image/upload/f_auto,q_auto,w_${width}/`,
        )} ${width}w`,
    )
    .join(", ");
};

function HeroBannerArtwork({ banner, priority = false }) {
  const desktopImage = getImageUrl(banner.desktopImage);
  const mobileImage = getImageUrl(banner.mobileImage);
  const fallbackImage = desktopImage || mobileImage;
  const mobileSrcSet = getCloudinarySrcSet(mobileImage, MOBILE_IMAGE_WIDTHS);

  if (!fallbackImage) return null;

  return (
    <picture className="block w-full">
      {mobileImage && (
        <source
          media="(max-width: 767px)"
          srcSet={mobileSrcSet || mobileImage}
          sizes="(min-width: 640px) calc(100vw - 48px), calc(100vw - 24px)"
        />
      )}
      <img
        src={fallbackImage}
        sizes="(min-width: 1440px) 1440px, (min-width: 640px) calc(100vw - 48px), calc(100vw - 24px)"
        alt={banner.title || "ELENZO gadgets and electronics offers"}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        className="block h-auto w-full object-contain object-center"
      />
    </picture>
  );
}

function FlagshipFeaturedShowcase({ product }) {
  if (!product) return null;

  const activeVariants = Array.isArray(product.variants)
    ? product.variants.filter((v) => v?.isActive !== false)
    : [];
  const variant =
    activeVariants.find((v) => v.isDefault) || activeVariants[0] || null;

  const price = Number(variant?.sellingPrice ?? product.basePrice ?? 0);
  const mrp = Number(variant?.mrp ?? product.mrp ?? 0);
  const discount =
    mrp > price && mrp > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;

  const imageUrl =
    getImageUrl(product.thumbnail) || getImageUrl(product.images?.[0]);

  const highlights = Array.isArray(product.highlights)
    ? product.highlights
        .map((item) => (typeof item === "string" ? item : item?.text))
        .filter(Boolean)
        .slice(0, 4)
    : [];

  return (
    <div className="mt-5 overflow-hidden rounded-[24px] border border-[#E2E8F0] bg-[linear-gradient(135deg,#FFFFFF_0%,#F8FBFF_55%,#EFF6FF_100%)] p-4 shadow-[0_12px_36px_rgba(8,43,112,0.06)] sm:mt-6 sm:rounded-[28px] sm:p-5 lg:p-6">
      <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12 lg:gap-8">
        {/* Large Product Visual */}
        <Link
          href={`/products/${product.slug}`}
          aria-label={`View ${product.name}`}
          className="group relative flex h-[270px] w-full items-center justify-center overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-1.5 shadow-xs transition-colors duration-200 hover:border-[#0755E9]/35 sm:h-[330px] sm:p-2 lg:col-span-5 lg:h-[380px]"
        >
          {discount > 0 && (
            <span className="absolute left-2.5 top-2.5 z-10 rounded-full bg-[#0755E9] px-2.5 py-1 text-[11px] font-bold tracking-wide text-white shadow-xs tabular-nums">
              {discount}% OFF
            </span>
          )}

          {imageUrl ? (
            <DynamicImage
              src={imageUrl}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-105"
            />
          ) : (
            <Package size={56} strokeWidth={1.2} className="text-slate-300" />
          )}
        </Link>

        {/* Flagship Product Details */}
        <div className="flex min-w-0 flex-col justify-center lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0755E9]/20 bg-[#EFF6FF] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0755E9]">
              <Sparkles size={12} />
              Featured Flagship
            </span>
            {product.brand && (
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#64748B]">
                {product.brand}
              </span>
            )}
          </div>

          <Link href={`/products/${product.slug}`} className="group mt-3 block">
            <h2 className="text-xl font-bold leading-tight tracking-[-0.03em] text-[#101828] transition-colors group-hover:text-[#0755E9] sm:text-2xl lg:text-3xl">
              {product.name}
            </h2>
          </Link>

          {product.shortDescription && (
            <p className="mt-2.5 max-w-2xl text-sm leading-6 text-[#64748B]">
              {product.shortDescription}
            </p>
          )}

          {highlights.length > 0 && (
            <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {highlights.map((text, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2 rounded-xl border border-[#E2E8F0]/80 bg-white/85 px-3 py-2 text-xs font-medium text-[#101828]"
                >
                  <CheckCircle2
                    size={15}
                    className="mt-0.5 shrink-0 text-[#0755E9]"
                  />
                  <span className="line-clamp-2 leading-snug">{text}</span>
                </li>
              ))}
            </ul>
          )}

          {/* Price & Actions */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E8F0] pt-5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="text-2xl font-extrabold tracking-tight text-[#101828] tabular-nums sm:text-3xl">
                  {formatPrice(price)}
                </span>
                {mrp > price && (
                  <span className="text-sm font-medium text-[#64748B] line-through tabular-nums sm:text-base">
                    {formatPrice(mrp)}
                  </span>
                )}
                {discount > 0 && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 tabular-nums">
                    Save {formatPrice(mrp - price)}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={`/products/${product.slug}`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0755E9] px-5 text-sm font-bold text-white shadow-xs transition hover:bg-[#082B70] active:scale-[0.98]"
              >
                View Product
                <ArrowUpRight size={16} />
              </Link>

              <Link
                href="/products"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#101828] transition hover:border-[#0755E9] hover:bg-[#EFF6FF] hover:text-[#0755E9]"
              >
                Explore Products
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HeroBanner({
  initialBanners = [],
  featuredProducts = [],
  featuredLoading = false,
}) {
  const dispatch = useDispatch();

  const reduxBanners = useSelector(
    (state) => state.banners?.bannersByPlacement?.home_hero || [],
  );
  const banners = initialBanners.length > 0 ? initialBanners : reduxBanners;

  const [swiper, setSwiper] = useState(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const isMounted = useSyncExternalStore(
    subscribeToNothing,
    getMountedSnapshot,
    getServerSnapshot,
  );

  useEffect(() => {
    if (initialBanners.length > 0) {
      dispatch(
        hydrateActiveBanners({
          placement: "home",
          position: "hero",
          banners: initialBanners,
        }),
      );
      return;
    }

    dispatch(fetchActiveBanners({ placement: "home", position: "hero" }));
  }, [dispatch, initialBanners]);

  const validBanners = useMemo(
    () =>
      banners.filter(
        (banner) =>
          getImageUrl(banner.desktopImage) || getImageUrl(banner.mobileImage),
      ),
    [banners],
  );

  const spotlightProduct = featuredProducts[0] || null;
  const activeBanner = validBanners[activeSlideIndex] || validBanners[0] || null;

  return (
    <section
      aria-label="ELENZO featured hero"
      className="w-full bg-[linear-gradient(180deg,#EFF6FF_0%,#FFFFFF_100%)] pb-4 pt-4 sm:pb-6 sm:pt-6"
    >
      <div className="mx-auto w-full max-w-[1440px] px-3 sm:px-6 lg:px-8">
        {/* FULL-WIDTH HERO BANNER */}
        {validBanners.length > 0 ? (
          <div className="overflow-hidden rounded-[24px] border border-[#E2E8F0] bg-white shadow-[0_18px_50px_rgba(8,43,112,0.08)] sm:rounded-[28px]">
            <div className="relative w-full overflow-hidden bg-[#EFF6FF]">
              {isMounted && (
                <Swiper
                  modules={[Autoplay, Pagination, A11y]}
                  onSwiper={setSwiper}
                  onSlideChange={(instance) =>
                    setActiveSlideIndex(instance.realIndex ?? 0)
                  }
                  slidesPerView={1}
                  spaceBetween={0}
                  autoHeight
                  loop={validBanners.length > 1}
                  speed={650}
                  autoplay={
                    validBanners.length > 1
                      ? {
                          delay: 5000,
                          disableOnInteraction: false,
                          pauseOnMouseEnter: true,
                        }
                      : false
                  }
                  pagination={{ clickable: true }}
                  a11y={{ enabled: true }}
                  className="
                    w-full
                    [&_.swiper-pagination]:!bottom-3.5
                    [&_.swiper-pagination-bullet]:!h-2
                    [&_.swiper-pagination-bullet]:!w-2
                    [&_.swiper-pagination-bullet]:!bg-white
                    [&_.swiper-pagination-bullet]:!opacity-80
                    [&_.swiper-pagination-bullet-active]:!w-7
                    [&_.swiper-pagination-bullet-active]:!rounded-full
                    [&_.swiper-pagination-bullet-active]:!bg-[#0755E9]
                    [&_.swiper-pagination-bullet-active]:!opacity-100
                  "
                >
                  {validBanners.map((banner, index) => (
                    <SwiperSlide key={banner._id || index}>
                      <Link
                        href={banner.buttonLink || "/products"}
                        aria-label={
                          banner.title || "ELENZO gadgets and electronics offers"
                        }
                        className="block w-full"
                      >
                        <HeroBannerArtwork
                          banner={banner}
                          priority={index === 0}
                        />
                      </Link>
                    </SwiperSlide>
                  ))}
                </Swiper>
              )}

              {!isMounted && activeBanner && (
                <Link
                  href={activeBanner.buttonLink || "/products"}
                  aria-label={
                    activeBanner.title ||
                    "ELENZO gadgets and electronics offers"
                  }
                  className="block w-full"
                >
                  <HeroBannerArtwork banner={activeBanner} priority />
                </Link>
              )}

              {validBanners.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => swiper?.slidePrev()}
                    aria-label="Previous hero banner"
                    disabled={!swiper}
                    className="absolute left-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#E2E8F0] bg-white/95 text-[#101828] shadow-sm transition hover:border-[#0755E9] hover:bg-[#0755E9] hover:text-white disabled:opacity-40 sm:left-5 sm:h-10 sm:w-10"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  <button
                    type="button"
                    onClick={() => swiper?.slideNext()}
                    aria-label="Next hero banner"
                    disabled={!swiper}
                    className="absolute right-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#E2E8F0] bg-white/95 text-[#101828] shadow-sm transition hover:border-[#0755E9] hover:bg-[#0755E9] hover:text-white disabled:opacity-40 sm:right-5 sm:h-10 sm:w-10"
                  >
                    <ChevronRight size={18} />
                  </button>
                </>
              )}
            </div>

            {/* FULL-WIDTH EDITORIAL BAR FOR ACTIVE BANNER */}
            {activeBanner && (
              <div className="flex flex-col justify-between gap-4 border-t border-[#E2E8F0] bg-white px-5 py-4 sm:flex-row sm:items-center sm:px-7 sm:py-5">
                <div className="min-w-0">
                  {activeBanner.subtitle && (
                    <p className="truncate text-[11px] font-bold uppercase tracking-[0.16em] text-[#0755E9]">
                      {activeBanner.subtitle}
                    </p>
                  )}
                  <h1 className="mt-1 line-clamp-2 break-words text-xl font-bold leading-tight tracking-[-0.03em] text-[#101828] sm:text-2xl lg:text-[28px]">
                    {activeBanner.title}
                  </h1>
                  {activeBanner.description && (
                    <p className="mt-1 line-clamp-2 max-w-3xl break-words text-xs leading-5 text-[#64748B] sm:text-sm">
                      {activeBanner.description}
                    </p>
                  )}
                </div>

                <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:shrink-0">
                  <Link
                    href={activeBanner.buttonLink || "/products"}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0755E9] px-5 text-xs font-bold text-white shadow-xs transition hover:bg-[#082B70] sm:text-sm"
                  >
                    {activeBanner.buttonText || "Shop Now"}
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>

                  <Link
                    href="/products"
                    className="inline-flex h-11 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 text-xs font-semibold text-[#101828] transition hover:border-[#0755E9] hover:bg-[#EFF6FF] hover:text-[#0755E9] sm:text-sm"
                  >
                    Explore Products
                  </Link>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* FULL-WIDTH APPLE/NOTHING-INSPIRED EDITORIAL FALLBACK */
          <div className="relative overflow-hidden rounded-[24px] border border-[#082B70]/15 bg-[linear-gradient(125deg,#082B70_0%,#0755E9_100%)] px-6 py-10 text-white shadow-[0_20px_56px_rgba(8,43,112,0.16)] sm:rounded-[28px] sm:px-10 sm:py-14 lg:px-14 lg:py-16">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-blue-100">
                <Sparkles size={13} />
                ELENZO Gadgets &amp; Electronics
              </span>

              <h1 className="mt-5 text-3xl font-bold leading-[1.08] tracking-[-0.04em] text-white sm:text-5xl lg:text-6xl">
                Precision Tech &amp; Everyday Gadgets.
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-6 text-blue-100/90 sm:text-base sm:leading-7">
                Discover curated audio gear, fast-charging accessories, and
                smart everyday electronics backed by secure checkout and
                reliable delivery across India.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/products"
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-6 text-sm font-bold text-[#0755E9] shadow-sm transition hover:bg-[#EFF6FF]"
                >
                  Shop Now
                  <ArrowRight size={16} />
                </Link>

                <Link
                  href="/categories"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 text-sm font-semibold text-white transition hover:bg-white/20"
                >
                  Explore Products
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* INTEGRATED FULL-WIDTH FEATURED PRODUCT SHOWCASE */}
        {featuredLoading && !spotlightProduct ? (
          <div
            aria-hidden="true"
            className="mt-5 h-64 animate-pulse rounded-[24px] border border-[#E2E8F0] bg-white sm:mt-6 sm:rounded-[28px]"
          />
        ) : (
          <FlagshipFeaturedShowcase product={spotlightProduct} />
        )}
      </div>
    </section>
  );
}
