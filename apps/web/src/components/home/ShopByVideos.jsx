"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Play,
  RefreshCw,
  ShoppingBag,
  Video,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { A11y, FreeMode } from "swiper/modules";

import "swiper/css";
import "swiper/css/free-mode";

import useClientMounted from "@/hooks/useClientMounted";
import { fetchActiveProductVideos } from "@/store/thunks/productVideoThunks";

/* ========================================
   HELPERS
======================================== */

const getProduct = (item) =>
  item?.product && typeof item.product === "object" ? item.product : null;

const getVideoTitle = (item) => {
  const product = getProduct(item);
  return item?.title || product?.name || product?.title || "Featured Product";
};

const getVideoDescription = (item) => {
  const product = getProduct(item);
  return (
    item?.description ||
    product?.shortDescription ||
    product?.description ||
    "Discover the latest technology at ELENZO."
  );
};

const getVideoCategory = (item) => {
  const product = getProduct(item);
  const category =
    product?.category?.name ||
    product?.categoryName ||
    (typeof product?.category === "string" ? product.category : null);
  return category || "ELENZO Reel";
};

const getVideoPricing = (item) => {
  const product = getProduct(item);
  const activeVariant = Array.isArray(product?.variants)
    ? product.variants.find((v) => v?.isDefault && v?.isActive !== false) ||
      product.variants.find((v) => v?.isActive !== false) ||
      product.variants[0]
    : null;
  const rawPrice = activeVariant?.sellingPrice ?? product?.basePrice ?? null;
  const rawMrp = activeVariant?.mrp ?? product?.mrp ?? null;

  const numericPrice =
    rawPrice !== null && rawPrice !== undefined && rawPrice !== ""
      ? Number(rawPrice)
      : NaN;
  const numericMrp =
    rawMrp !== null && rawMrp !== undefined && rawMrp !== ""
      ? Number(rawMrp)
      : NaN;

  const formatINR = (val) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);

  const hasPrice = Number.isFinite(numericPrice) && numericPrice > 0;
  const hasMrp = Number.isFinite(numericMrp) && numericMrp > numericPrice;
  const discount =
    hasPrice && hasMrp
      ? Math.round(((numericMrp - numericPrice) / numericMrp) * 100)
      : 0;

  return {
    price: hasPrice ? formatINR(numericPrice) : null,
    mrp: hasMrp ? formatINR(numericMrp) : null,
    discount,
  };
};

const getVideoUrl = (item) => item?.videoUrl || "";
const getThumbnailUrl = (item) => item?.thumbnailUrl || "";
const getProductHref = (item) => {
  const product = getProduct(item);
  return product?.slug ? `/products/${product.slug}` : "/products";
};
const getVideoId = (item) => item?._id || item?.id;

/* ========================================
   REEL VIDEO CARD
======================================== */

function VideoCard({ item, onPlay, autoPreviewEnabled }) {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const videoUrl = getVideoUrl(item);
  const thumbnailUrl = getThumbnailUrl(item);
  const title = getVideoTitle(item);
  const category = getVideoCategory(item);
  const { price, mrp, discount } = getVideoPricing(item);

  useEffect(() => {
    const video = videoRef.current;

    if (!video || !videoUrl || !autoPreviewEnabled) {
      if (video) {
        video.pause();
        setIsPlaying(false);
      }
      return;
    }

    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
          video
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        } else {
          video.pause();
          setIsPlaying(false);
        }
      },
      { threshold: [0, 0.6, 1] },
    );

    observer.observe(video);

    return () => {
      observer.disconnect();
      video.pause();
      setIsPlaying(false);
    };
  }, [videoUrl, autoPreviewEnabled]);

  return (
    <article className="group relative aspect-[9/16] w-full overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#082B70] shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#0755E9]/40 hover:shadow-[0_18px_40px_rgba(8,43,112,0.18)]">
      {/* Clickable Reel Surface */}
      <button
        type="button"
        onClick={() => onPlay(item)}
        aria-label={`Watch ${title}`}
        className="absolute inset-0 z-10 h-full w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0755E9]"
      >
        <span className="sr-only">Play video for {title}</span>
      </button>

      {videoUrl ? (
        <video
          ref={videoRef}
          src={videoUrl}
          poster={thumbnailUrl || undefined}
          muted
          loop
          playsInline
          preload="none"
          aria-label={`Preview of ${title}`}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full items-center justify-center bg-[#EFF6FF]">
          <Video className="h-10 w-10 text-[#0755E9]/40" />
        </div>
      )}

      {/* Top Gradient & Badges */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 bg-gradient-to-b from-black/60 via-black/20 to-transparent p-3">
        <div className="flex max-w-[68%] flex-col items-start gap-1.5">
          <span className="max-w-full truncate rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold tracking-wide text-[#0755E9] shadow-xs">
            {category}
          </span>
          {discount > 0 && (
            <span className="rounded-full bg-[#0755E9] px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs tabular-nums">
              {discount}% OFF
            </span>
          )}
        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-md">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isPlaying ? "animate-pulse bg-emerald-400" : "bg-white"
            }`}
          />
          {isPlaying ? "Playing" : "Reel"}
        </span>
      </div>

      {/* Subtle Center Play Icon */}
      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-black/35 text-white shadow-lg backdrop-blur-md transition-all duration-300 group-hover:scale-110 group-hover:bg-[#0755E9] group-hover:border-[#0755E9]">
          <Play size={18} fill="currentColor" className="ml-0.5" />
        </span>
      </div>

      {/* Bottom Product Overlay */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#082B70]/95 via-[#082B70]/75 to-transparent p-3.5 pt-12">
        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-white drop-shadow-xs">
          {title}
        </h3>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-white tabular-nums">
              {price || "Explore"}
            </p>
            {mrp && (
              <p className="text-[11px] font-medium text-blue-200/85 line-through tabular-nums">
                {mrp}
              </p>
            )}
          </div>

          <Link
            href={getProductHref(item)}
            className="pointer-events-auto relative z-30 inline-flex shrink-0 items-center gap-1 rounded-full bg-[#0755E9] px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-white hover:text-[#0755E9] active:scale-95"
          >
            <ShoppingBag size={12} />
            Shop Now
          </Link>
        </div>
      </div>
    </article>
  );
}

/* ========================================
   LOADING SKELETON
======================================== */

function VideoSkeleton() {
  return (
    <div className="aspect-[9/16] w-[195px] shrink-0 animate-pulse rounded-2xl border border-[#E2E8F0] bg-slate-100 sm:w-[220px] lg:w-[236px]" />
  );
}

/* ========================================
   SECTION HEADER
======================================== */

function SectionHeader() {
  return (
    <div className="min-w-0">
      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0755E9]">
        ELENZO Reels
      </span>

      <h2 className="mt-1 text-xl font-bold tracking-tight text-[#101828] sm:text-2xl">
        See Gadgets in Action
      </h2>

      <p className="mt-1 text-xs text-[#64748B] sm:text-sm">
        Quick hands-on product stories — tap any reel to watch and shop.
      </p>
    </div>
  );
}

/* ========================================
   VIDEO MODAL
======================================== */

function VideoModal({ item, onClose }) {
  const videoRef = useRef(null);
  const closeButtonRef = useRef(null);

  const [muted, setMuted] = useState(true);
  const [videoError, setVideoError] = useState(false);

  const title = getVideoTitle(item);
  const description = getVideoDescription(item);
  const category = getVideoCategory(item);
  const { price, mrp, discount } = getVideoPricing(item);
  const videoUrl = getVideoUrl(item);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.play().catch(() => {});
    }
  }, [item]);

  return (
    <div
      role="presentation"
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#082B70]/85 p-3 backdrop-blur-md sm:p-5"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shop-video-title"
        aria-describedby="shop-video-description"
        onClick={(event) => event.stopPropagation()}
        className="relative max-h-[92vh] w-full max-w-[390px] overflow-y-auto rounded-2xl bg-black shadow-2xl"
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close video"
          className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-white hover:text-[#0755E9]"
        >
          <X size={19} />
        </button>

        {!videoError && (
          <button
            type="button"
            onClick={() => setMuted((previous) => !previous)}
            aria-label={muted ? "Unmute video" : "Mute video"}
            className="absolute right-14 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-white hover:text-[#0755E9]"
          >
            {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
        )}

        {videoError || !videoUrl ? (
          <div className="flex aspect-[9/16] flex-col items-center justify-center gap-3 bg-slate-900 p-6 text-center text-white">
            <Video size={36} />
            <p className="text-sm font-semibold">Unable to play this video.</p>
            <p className="text-xs text-slate-400">
              Please check your connection or try another video.
            </p>
          </div>
        ) : (
          <video
            ref={videoRef}
            key={getVideoId(item) || videoUrl}
            src={videoUrl}
            poster={getThumbnailUrl(item) || undefined}
            autoPlay
            controls
            playsInline
            muted={muted}
            preload="metadata"
            onError={() => setVideoError(true)}
            className="aspect-[9/16] max-h-[68vh] w-full bg-black object-contain"
          />
        )}

        <div className="bg-white px-5 py-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#0755E9]">
            {category}
          </p>

          <h3
            id="shop-video-title"
            className="mt-1 text-base font-extrabold text-[#101828]"
          >
            {title}
          </h3>

          <p
            id="shop-video-description"
            className="mt-1 line-clamp-2 text-xs leading-5 text-[#64748B]"
          >
            {description}
          </p>

          <div className="mt-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                Price
              </p>
              <div className="flex items-baseline gap-2">
                <p className="text-base font-extrabold text-[#101828] tabular-nums">
                  {price || "Explore product"}
                </p>
                {mrp && (
                  <p className="text-xs text-[#64748B] line-through tabular-nums">
                    {mrp}
                  </p>
                )}
                {discount > 0 && (
                  <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-bold text-[#0755E9]">
                    {discount}% OFF
                  </span>
                )}
              </div>
            </div>

            <Link
              href={getProductHref(item)}
              onClick={onClose}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0755E9] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#0645C4]"
            >
              <ShoppingBag size={14} />
              Shop Now
              <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ========================================
   MAIN COMPONENT
======================================== */

export default function ShopByVideos() {
  const dispatch = useDispatch();

  const {
    activeVideos = [],
    loading = false,
    error = null,
  } = useSelector((state) => state.productVideos || {});

  const isMounted = useClientMounted();
  const [swiper, setSwiper] = useState(null);
  const [navigation, setNavigation] = useState({
    isBeginning: true,
    isEnd: true,
  });
  const [activeVideo, setActiveVideo] = useState(null);

  useEffect(() => {
    dispatch(fetchActiveProductVideos());
  }, [dispatch]);

  const openVideo = useCallback((item) => setActiveVideo(item), []);
  const closeVideo = useCallback(() => setActiveVideo(null), []);
  const handleRetry = useCallback(
    () => dispatch(fetchActiveProductVideos()),
    [dispatch],
  );

  const handleSwiper = useCallback((instance) => {
    setSwiper(instance);
    setNavigation({
      isBeginning: instance.isBeginning,
      isEnd: instance.isEnd,
    });
  }, []);

  const updateNavigation = useCallback((instance) => {
    if (!instance || instance.destroyed) return;
    setNavigation({
      isBeginning: instance.isBeginning,
      isEnd: instance.isEnd,
    });
  }, []);

  const autoPreviewEnabled = !activeVideo;
  const videos = Array.isArray(activeVideos)
    ? activeVideos.filter((item) => getVideoUrl(item))
    : [];
  const canNavigate = swiper && !swiper.destroyed && !swiper.isLocked;

  if (loading && videos.length === 0) {
    return (
      <section className="w-full overflow-hidden">
        <SectionHeader />
        <div className="mt-5 flex gap-3 overflow-hidden sm:gap-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <VideoSkeleton key={index} />
          ))}
        </div>
      </section>
    );
  }

  if (error && videos.length === 0) {
    return (
      <section className="w-full rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-8 text-center">
        <div className="mx-auto flex max-w-md flex-col items-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500">
            <Video size={22} />
          </div>
          <h3 className="mt-3 text-sm font-bold text-[#101828]">
            Unable to load product reels
          </h3>
          <p className="mt-1 text-xs text-[#64748B]">
            {typeof error === "string"
              ? error
              : "Something went wrong. Please try again."}
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0755E9] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0645C4]"
          >
            <RefreshCw size={14} />
            Try Again
          </button>
        </div>
      </section>
    );
  }

  if (!videos.length) {
    return null;
  }

  return (
    <>
      <section className="w-full overflow-hidden">
        <div className="mb-5 flex items-end justify-between gap-4">
          <SectionHeader />

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => swiper?.slidePrev(400)}
              disabled={!canNavigate || navigation.isBeginning}
              aria-label="Previous videos"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#101828] transition hover:border-[#0755E9] hover:bg-[#0755E9] hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronLeft size={17} />
            </button>

            <button
              type="button"
              onClick={() => swiper?.slideNext(400)}
              disabled={!canNavigate || navigation.isEnd}
              aria-label="Next videos"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#101828] transition hover:border-[#0755E9] hover:bg-[#0755E9] hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>

        {isMounted ? (
          <Swiper
            modules={[FreeMode, A11y]}
            onSwiper={handleSwiper}
            onSlideChange={updateNavigation}
            onResize={updateNavigation}
            onReachBeginning={updateNavigation}
            onReachEnd={updateNavigation}
            onFromEdge={updateNavigation}
            slidesPerView="auto"
            spaceBetween={12}
            freeMode={{ enabled: true, momentum: true, sticky: false }}
            grabCursor
            watchOverflow
            breakpoints={{
              640: { spaceBetween: 16 },
              1024: { spaceBetween: 18 },
            }}
            a11y={{
              enabled: true,
              containerMessage: "ELENZO video collection",
            }}
            className="w-full overflow-hidden"
          >
            {videos.map((item, index) => (
              <SwiperSlide
                key={getVideoId(item) || index}
                className="!h-auto !w-[195px] sm:!w-[220px] lg:!w-[236px]"
              >
                <VideoCard
                  item={item}
                  onPlay={openVideo}
                  autoPreviewEnabled={autoPreviewEnabled}
                />
              </SwiperSlide>
            ))}
          </Swiper>
        ) : (
          <div className="flex gap-3 overflow-hidden sm:gap-4">
            {videos.map((item, index) => (
              <div
                key={getVideoId(item) || index}
                className="w-[195px] shrink-0 sm:w-[220px] lg:w-[236px]"
              >
                <VideoCard
                  item={item}
                  onPlay={openVideo}
                  autoPreviewEnabled={false}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {activeVideo && <VideoModal item={activeVideo} onClose={closeVideo} />}
    </>
  );
}
