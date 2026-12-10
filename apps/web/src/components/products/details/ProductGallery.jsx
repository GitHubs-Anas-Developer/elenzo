"use client";
import DynamicImage from "@/components/common/DynamicImage";

import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Package,
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

export default function ProductGallery({
  productImages = [],
  productName = "Product",
  selectedImage,
  setSelectedImage,
  discountPercentage = 0,
}) {
  const shouldReduceMotion = useReducedMotion();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const touchStartX = useRef(null);

  const images = useMemo(
    () =>
      Array.from(
        new Set(
          (Array.isArray(productImages) ? productImages : []).filter(
            (image) => typeof image === "string" && image.trim() !== ""
          )
        )
      ),
    [productImages]
  );

  const safeSelectedImage = images.includes(selectedImage)
    ? selectedImage
    : images[0] || null;

  const currentIndex = safeSelectedImage
    ? images.indexOf(safeSelectedImage)
    : 0;

  const totalImages = images.length;

  useEffect(() => {
    if (!images.length) {
      if (selectedImage !== null) {
        setSelectedImage?.(null);
      }
      return;
    }

    if (!images.includes(selectedImage)) {
      setSelectedImage?.(images[0]);
    }
  }, [images, selectedImage, setSelectedImage]);

  useEffect(() => {
    queueMicrotask(() => setIsZoomed(false));
  }, [safeSelectedImage]);

  const showNext = useCallback(() => {
    if (totalImages <= 1) return;
    const nextIndex = (currentIndex + 1) % totalImages;
    setSelectedImage?.(images[nextIndex]);
  }, [currentIndex, images, setSelectedImage, totalImages]);

  const showPrevious = useCallback(() => {
    if (totalImages <= 1) return;
    const previousIndex = (currentIndex - 1 + totalImages) % totalImages;
    setSelectedImage?.(images[previousIndex]);
  }, [currentIndex, images, setSelectedImage, totalImages]);

  const handleTouchStart = (event) => {
    touchStartX.current = event.touches[0].clientX;
  };

  const handleTouchEnd = (event) => {
    if (touchStartX.current === null) return;
    const touchEndX = event.changedTouches[0].clientX;
    const difference = touchStartX.current - touchEndX;
    if (Math.abs(difference) > 50) {
      difference > 0 ? showNext() : showPrevious();
    }
    touchStartX.current = null;
  };

  useEffect(() => {
    if (!isFullscreen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsFullscreen(false);
        setIsZoomed(false);
      }
      if (event.key === "ArrowRight") showNext();
      if (event.key === "ArrowLeft") showPrevious();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFullscreen, currentIndex, showNext, showPrevious, totalImages]);

  if (!totalImages) {
    return (
      <div className="flex aspect-square w-full items-center justify-center rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-3 text-[#64748B]">
          <Package size={48} strokeWidth={1.3} aria-hidden="true" />
          <p className="text-sm font-medium">Product image unavailable</p>
        </div>
      </div>
    );
  }

  return (
    <section className="w-full" aria-label="Product gallery">
      <div className="flex flex-col gap-2 lg:flex-row-reverse lg:items-center lg:gap-3">
        {/* Main Product Stage */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative aspect-square w-full min-w-0 flex-1 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white"
        >
          <button
            type="button"
            onClick={() => setIsZoomed((value) => !value)}
            aria-label={isZoomed ? "Reset product image zoom" : "Zoom product image"}
            className={`flex h-full w-full items-center justify-center overflow-hidden p-3 sm:p-5 ${
              isZoomed ? "cursor-zoom-out" : "cursor-zoom-in"
            }`}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={safeSelectedImage}
                initial={
                  shouldReduceMotion ? false : { opacity: 0, scale: 0.985 }
                }
                animate={{ opacity: 1, scale: 1 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
                className="h-full w-full"
              >
                <DynamicImage
                  src={safeSelectedImage}
                  alt={`${productName} view ${currentIndex + 1}`}
                  draggable="false"
                  className={`h-full w-full select-none object-contain transition-transform duration-300 ease-out ${
                    isZoomed ? "scale-125" : "scale-100"
                  }`}
                />
              </motion.div>
            </AnimatePresence>
          </button>

          {/* Discount Pill */}
          {Number(discountPercentage) > 0 && (
            <span className="absolute left-3.5 top-3.5 z-10 inline-flex items-center rounded-full bg-[#0755E9] px-3 py-1 text-xs font-bold text-white shadow-xs tabular-nums sm:left-4 sm:top-4">
              {discountPercentage}% OFF
            </span>
          )}

          {/* Fullscreen control */}
          <div className="absolute right-3.5 top-3.5 z-20 sm:right-4 sm:top-4">
            <button
              type="button"
              onClick={() => {
                setIsFullscreen(true);
                setIsZoomed(false);
              }}
              aria-label="View fullscreen image"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E8F0] bg-white/95 text-[#64748B] shadow-xs backdrop-blur-xs transition hover:border-[#0755E9]/40 hover:bg-[#EFF6FF] hover:text-[#0755E9] sm:h-10 sm:w-10"
            >
              <Maximize2 size={16} />
            </button>
          </div>

          {/* Prev / Next Arrows */}
          {totalImages > 1 && (
            <>
              <button
                type="button"
                onClick={showPrevious}
                aria-label="Previous image"
                className="absolute left-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#E2E8F0] bg-white/95 text-[#101828] shadow-xs backdrop-blur-xs transition hover:border-[#0755E9]/40 hover:bg-[#EFF6FF] hover:text-[#0755E9] sm:h-10 sm:w-10"
              >
                <ChevronLeft size={19} />
              </button>

              <button
                type="button"
                onClick={showNext}
                aria-label="Next image"
                className="absolute right-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#E2E8F0] bg-white/95 text-[#101828] shadow-xs backdrop-blur-xs transition hover:border-[#0755E9]/40 hover:bg-[#EFF6FF] hover:text-[#0755E9] sm:h-10 sm:w-10"
              >
                <ChevronRight size={19} />
              </button>
            </>
          )}

          {/* Bottom Bar: Zoom hint + Counter */}
          <div className="pointer-events-none absolute inset-x-3.5 bottom-3.5 z-10 flex items-center justify-between gap-2 sm:inset-x-4 sm:bottom-4">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-white/90 px-2.5 py-1 text-[11px] font-medium text-[#64748B] backdrop-blur-xs">
              {isZoomed ? <ZoomOut size={12} /> : <ZoomIn size={12} />}
              <span className="hidden sm:inline">
                {isZoomed ? "Click to reset" : "Click to zoom"}
              </span>
            </span>

            {totalImages > 1 && (
              <span className="rounded-full bg-[#101828]/75 px-2.5 py-1 text-[11px] font-semibold text-white tabular-nums backdrop-blur-xs">
                {currentIndex + 1} / {totalImages}
              </span>
            )}
          </div>
        </div>

        {/* Thumbnails: Vertical column on Desktop, horizontal row on Mobile/Tablet */}
        {totalImages > 1 && (
          <div className="flex min-w-0 gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:max-h-[480px] lg:w-[82px] lg:shrink-0 lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto">
            {images.map((image, index) => {
              const isActive = safeSelectedImage === image;

              return (
                <motion.button
                  key={`${image}-${index}`}
                  type="button"
                  onClick={() => setSelectedImage?.(image)}
                  aria-label={`Select image ${index + 1}`}
                  aria-pressed={isActive}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                  className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white p-1.5 transition-all lg:h-[72px] lg:w-[72px] ${
                    isActive
                      ? "border-[#0755E9] ring-2 ring-[#EFF6FF]"
                      : "border-[#E2E8F0] hover:border-[#0755E9]/45"
                  }`}
                >
                  <DynamicImage
                    src={image}
                    alt={`${productName} thumbnail ${index + 1}`}
                    loading="lazy"
                    draggable="false"
                    className="h-full w-full object-contain"
                  />
                </motion.button>
              );
            })}
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox */}
      <AnimatePresence>
        {isFullscreen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Fullscreen product gallery"
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/95 p-4"
            onClick={() => {
              setIsFullscreen(false);
              setIsZoomed(false);
            }}
          >
          <button
            type="button"
            onClick={() => {
              setIsFullscreen(false);
              setIsZoomed(false);
            }}
            aria-label="Close fullscreen"
            className="absolute right-4 top-4 z-30 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:right-6 sm:top-6"
          >
            <X size={22} />
          </button>

          <span className="absolute left-1/2 top-5 z-20 -translate-x-1/2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold text-white tabular-nums sm:text-sm">
            {currentIndex + 1} / {totalImages}
          </span>

          <div
            className="flex h-full w-full items-center justify-center overflow-hidden"
            onClick={(event) => event.stopPropagation()}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={safeSelectedImage}
                initial={
                  shouldReduceMotion ? false : { opacity: 0, scale: 0.985 }
                }
                animate={{ opacity: 1, scale: 1 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
                className="flex h-full w-full items-center justify-center"
              >
                <DynamicImage
                  src={safeSelectedImage}
                  alt={`${productName} fullscreen view ${currentIndex + 1}`}
                  draggable="false"
                  onClick={() => setIsZoomed((value) => !value)}
                  className={`max-h-[85vh] max-w-full select-none object-contain transition-transform duration-300 ${
                    isZoomed ? "scale-150 cursor-zoom-out" : "scale-100 cursor-zoom-in"
                  }`}
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {totalImages > 1 && (
            <>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  showPrevious();
                }}
                aria-label="Previous image"
                className="absolute left-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:left-6"
              >
                <ChevronLeft size={24} />
              </button>

              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  showNext();
                }}
                aria-label="Next image"
                className="absolute right-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:right-6"
              >
                <ChevronRight size={24} />
              </button>
            </>
          )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}