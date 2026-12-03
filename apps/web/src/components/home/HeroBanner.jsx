"use client";
import DynamicImage from "@/components/common/DynamicImage";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { useDispatch, useSelector } from "react-redux";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Package,
  Sparkles,
} from "lucide-react";

import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination, A11y } from "swiper/modules";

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
    <picture className="relative block h-full w-full">
      {mobileImage && (
        <source
          media="(max-width: 767px)"
          srcSet={mobileSrcSet || mobileImage}
          sizes="(min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)"
        />
      )}
      <Image
        fill
        src={fallbackImage}
        sizes="(min-width: 1440px) 936px, (min-width: 1024px) 68vw, (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)"
        alt={banner.title || "ELENZO gadgets and electronics offers"}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        className="h-full w-full object-contain object-center"
      />
    </picture>
  );
}

function FeaturedSpotlightCard({ product }) {
  if (!product) return null;

  const variant =
    product.variants?.find((v) => v.isDefault && v.isActive !== false) ||
    product.variants?.[0];
  const price = product.basePrice ?? variant?.sellingPrice ?? 0;
  const mrp = variant?.mrp ?? 0;
  const discount =
    mrp > price && mrp > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const imageUrl =
    getImageUrl(product.thumbnail) || getImageUrl(product.images?.[0]);

  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[28px] border border-white bg-[linear-gradient(145deg,#e8f1ff_0%,#ffffff_52%,#f5f8ff_100%)] p-4 shadow-[0_20px_60px_rgba(25,66,130,0.10)] sm:p-5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0755E9] shadow-xs">
            <Sparkles size={12} />
            Featured Spotlight
          </span>

          {discount > 0 && (
            <span className="rounded-full bg-[#0755E9] px-2.5 py-1 text-[11px] font-bold text-white tabular-nums">
              {discount}% OFF
            </span>
          )}
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="group mt-4 flex aspect-[5/4] w-full items-center justify-center overflow-hidden rounded-[22px] border border-[#e6edf8] bg-white p-3 shadow-[0_8px_30px_rgba(16,24,40,0.04)] transition-colors duration-200 hover:border-[#0755E9]/30"
        >
          {imageUrl ? (
            <DynamicImage
              src={imageUrl}
              alt={product.name}
              loading="lazy"
              fetchPriority="auto"
              decoding="async"
              className="h-full w-full object-contain object-center transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <Package size={48} className="text-slate-300" />
          )}
        </Link>

        <div className="mt-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0755E9]">
            {product.brand || "Featured Tech"}
          </p>

          <Link href={`/products/${product.slug}`}>
            <h2 className="mt-1 line-clamp-2 text-base font-bold leading-snug text-[#101828] transition-colors hover:text-[#0755E9] sm:text-lg">
              {product.name}
            </h2>
          </Link>
        </div>
      </div>

      <div className="mt-4 border-t border-[#E2E8F0] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-xl font-extrabold tracking-tight text-[#101828] tabular-nums">
                {formatPrice(price)}
              </span>
              {mrp > price && (
                <span className="text-xs font-medium text-[#64748B] line-through tabular-nums">
                  {formatPrice(mrp)}
                </span>
              )}
            </div>
            {discount > 0 && (
              <p className="mt-0.5 text-[11px] font-semibold text-emerald-600 tabular-nums">
                Save {formatPrice(mrp - price)}
              </p>
            )}
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#0755E9] px-4 text-xs font-semibold text-white shadow-xs transition hover:bg-[#0645C4]"
          >
            View Deal
            <ArrowUpRight size={15} />
          </Link>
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
    (state) => state.banners?.bannersByPlacement?.home_hero || []
  );
  const banners = initialBanners.length > 0 ? initialBanners : reduxBanners;

  const [swiper, setSwiper] = useState(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const isMounted = useSyncExternalStore(
    subscribeToNothing,
    getMountedSnapshot,
    getServerSnapshot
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
          getImageUrl(banner.desktopImage) || getImageUrl(banner.mobileImage)
      ),
    [banners]
  );

  const spotlightProduct = featuredProducts[0] || null;
  const activeBanner = validBanners[activeSlideIndex] || validBanners[0] || null;
  const reserveSpotlightColumn = featuredLoading || Boolean(spotlightProduct);

  return (
    <section
      aria-label="Featured technology hero"
      className="relative isolate w-full overflow-hidden bg-[linear-gradient(180deg,#f4f8ff_0%,#ffffff_82%)] pb-5 pt-5 sm:pb-8 sm:pt-8"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-40 h-[480px] w-[480px] rounded-full bg-[#dbeafe]/65 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 top-1/3 h-[340px] w-[340px] rounded-full bg-[#eef4ff] blur-3xl" />
      <div className="relative z-10 mx-auto w-full max-w-[1536px] px-3 sm:px-6 lg:px-8">
        <div
          className={`grid grid-cols-1 gap-5 lg:items-stretch lg:gap-6 ${
            reserveSpotlightColumn
              ? "lg:grid-cols-[minmax(0,2.125fr)_minmax(0,1fr)]"
              : "lg:grid-cols-1"
          }`}
        >
          {/* MAIN HERO STAGE */}
          <div className="min-w-0">
            {validBanners.length > 0 ? (
              <div className="flex h-full flex-col overflow-hidden rounded-[28px] border border-white bg-white shadow-[0_22px_64px_rgba(15,40,90,0.12)]">
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#eff5ff] sm:aspect-[16/9] md:aspect-[2.18/1]">
                  {isMounted && (
                    <Swiper
                      modules={[Autoplay, Pagination, A11y]}
                      onSwiper={setSwiper}
                      onSlideChange={(instance) =>
                        setActiveSlideIndex(instance.realIndex ?? 0)
                      }
                      slidesPerView={1}
                      spaceBetween={0}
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
                        !absolute !inset-0 !h-full !w-full
                        w-full
                        [&_.swiper-pagination]:!bottom-3
                        [&_.swiper-pagination-bullet]:!h-2
                        [&_.swiper-pagination-bullet]:!w-2
                        [&_.swiper-pagination-bullet]:!bg-white
                        [&_.swiper-pagination-bullet]:!opacity-80
                        [&_.swiper-pagination-bullet-active]:!w-6
                        [&_.swiper-pagination-bullet-active]:!rounded-full
                        [&_.swiper-pagination-bullet-active]:!bg-[#0755E9]
                        [&_.swiper-pagination-bullet-active]:!opacity-100
                      "
                    >
                      {validBanners.map((banner, index) => {
                        const isActiveSlide = index === activeSlideIndex;
                        return (
                          <SwiperSlide
                            key={banner._id || index}
                            className="!h-full"
                          >
                            {isActiveSlide ? (
                              <Link
                                href={banner.buttonLink || "/products"}
                                aria-label={
                                  banner.title ||
                                  "ELENZO gadgets and electronics offers"
                                }
                                className="block h-full w-full"
                              >
                                <HeroBannerArtwork
                                  banner={banner}
                                  priority={index === 0}
                                />
                              </Link>
                            ) : (
                              <div
                                aria-hidden="true"
                                className="h-full w-full bg-[#EFF6FF]"
                              />
                            )}
                          </SwiperSlide>
                        );
                      })}
                    </Swiper>
                  )}

                  {!isMounted && activeBanner && (
                    <Link
                      href={activeBanner.buttonLink || "/products"}
                      aria-label={
                        activeBanner.title ||
                        "ELENZO gadgets and electronics offers"
                      }
                      className="absolute inset-0 block"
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
                        className="absolute left-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#E2E8F0] bg-white/95 text-[#101828] shadow-sm transition hover:border-[#0755E9] hover:bg-[#0755E9] hover:text-white disabled:opacity-40 sm:left-4 sm:h-10 sm:w-10"
                      >
                        <ChevronLeft size={18} />
                      </button>

                      <button
                        type="button"
                        onClick={() => swiper?.slideNext()}
                        aria-label="Next hero banner"
                        disabled={!swiper}
                        className="absolute right-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#E2E8F0] bg-white/95 text-[#101828] shadow-sm transition hover:border-[#0755E9] hover:bg-[#0755E9] hover:text-white disabled:opacity-40 sm:right-4 sm:h-10 sm:w-10"
                      >
                        <ChevronRight size={18} />
                      </button>
                    </>
                  )}
                </div>

                {/* CLEAN EDITORIAL FOOTER BAR FOR ACTIVE BANNER */}
                {activeBanner && (
                  <div className="flex min-h-[190px] flex-col justify-between gap-4 border-t border-[#e8edf5] bg-white px-5 py-5 sm:min-h-[152px] sm:flex-row sm:items-center sm:px-7 sm:py-5">
                    <div className="min-w-0">
                      <p className="h-4 truncate text-[11px] font-bold uppercase tracking-[0.14em] text-[#0755E9]">
                        {activeBanner.subtitle || "\u00a0"}
                      </p>
                      <h1 className="mt-1 line-clamp-2 min-h-11 break-words text-xl font-bold leading-[1.2] tracking-[-0.035em] text-[#101828] sm:text-2xl">
                        {activeBanner.title}
                      </h1>
                      <p className="mt-1 line-clamp-2 min-h-10 break-words text-xs leading-5 text-[#64748B] sm:text-sm">
                        {activeBanner.description || "\u00a0"}
                      </p>
                    </div>

                    <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:shrink-0">
                      <Link
                        href={activeBanner.buttonLink || "/products"}
                        className="inline-flex min-h-10 max-w-full items-center justify-center gap-2 rounded-xl bg-[#0755E9] px-4 py-2 text-left text-xs font-semibold leading-snug text-white shadow-xs transition hover:bg-[#0645C4] sm:text-sm"
                      >
                        {activeBanner.buttonText || "Shop Now"}
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>

                      <Link
                        href="/products"
                        className="inline-flex min-h-10 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#101828] transition hover:border-[#0755E9] hover:bg-[#EFF6FF] hover:text-[#0755E9] sm:text-sm"
                      >
                        All Products
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* EDITORIAL FALLBACK WHEN NO HERO BANNERS ARE CONFIGURED */
              <div className="relative flex h-full min-h-[420px] flex-col justify-between overflow-hidden rounded-[28px] border border-white/15 bg-[radial-gradient(circle_at_82%_22%,rgba(100,157,255,.38),transparent_26%),linear-gradient(125deg,#061d50_0%,#082b70_50%,#0755e9_100%)] p-6 text-white shadow-[0_22px_64px_rgba(15,40,90,0.18)] sm:min-h-[460px] sm:p-10 lg:p-12">
                <div className="relative z-10 max-w-xl">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-100">
                    <Sparkles size={13} />
                    ELENZO Tech Store
                  </span>

                  <h1 className="mt-5 max-w-2xl text-4xl font-bold leading-[1.05] tracking-[-0.055em] text-white sm:text-5xl lg:text-[64px]">
                    Smart Gadgets &amp; Everyday Electronics.
                  </h1>

                  <p className="mt-5 max-w-lg text-sm leading-7 text-blue-100/85 sm:text-base sm:leading-8">
                    Explore curated mobile accessories, audio gear, fast
                    chargers, and smart tech delivered reliably across India.
                  </p>
                </div>

                <div className="relative z-10 mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    href="/products"
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-[#0755E9] shadow-sm transition hover:bg-[#EFF6FF]"
                  >
                    Shop Collection
                    <ArrowRight size={16} />
                  </Link>

                  <Link
                    href="/categories"
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 text-sm font-semibold text-white transition hover:bg-white/20"
                  >
                    Browse Categories
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT DESKTOP FEATURED SPOTLIGHT (shown whenever real featured products exist) */}
          {reserveSpotlightColumn && (
            <div className="min-w-0">
              {spotlightProduct ? (
                <FeaturedSpotlightCard product={spotlightProduct} />
              ) : (
                <div
                  aria-hidden="true"
                  className="hidden min-h-[420px] animate-pulse rounded-2xl bg-slate-100 lg:block"
                />
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
