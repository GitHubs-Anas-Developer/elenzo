"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { MessageCircle, ShoppingBag, Zap, LoaderCircle } from "lucide-react";
import MiniCartDrawer from "@/components/cart/MiniCartDrawer";
import {
  buildWhatsAppProductMessage,
  createWhatsAppEnquiryUrl,
} from "@/lib/whatsappEnquiry.mjs";

function formatPrice(price) {
  return `₹${Number(price || 0).toLocaleString("en-IN")}`;
}

export default function ProductActions({
  onAddToCart,
  onBuyNow,
  cartIsMutating = false,
  canPurchase = false,
  sellingPrice = 0,
  mrp = 0,
  discount = 0,
  whatsappPhoneNumber = "",
  productName = "",
  selectedVariant = null,
}) {
  const shouldReduceMotion = useReducedMotion();
  const [isCartOpen, setIsCartOpen] = useState(false);

  const handleAddToCart = async () => {
    const added = await onAddToCart?.();
    if (added) {
      setIsCartOpen(true);
    }
  };

  const handleWhatsAppEnquiry = () => {
    if (!whatsappPhoneNumber || typeof window === "undefined") return;

    const message = buildWhatsAppProductMessage({
      productName,
      price: sellingPrice,
      variant: selectedVariant,
      productUrl: window.location.href,
    });
    const enquiryUrl = createWhatsAppEnquiryUrl(whatsappPhoneNumber, message);
    if (!enquiryUrl) return;

    window.open(enquiryUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <section className="mt-5" aria-label="Purchase actions">
        <div className="flex items-stretch gap-2.5 sm:gap-3">
          <motion.button
            type="button"
            disabled={!canPurchase || cartIsMutating}
            onClick={handleAddToCart}
            whileTap={
              shouldReduceMotion || !canPurchase || cartIsMutating
                ? undefined
                : { scale: 0.98 }
            }
            className="inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-[#0755E9] px-4 text-xs font-bold text-white shadow-[0_6px_16px_rgba(7,85,233,0.18)] transition hover:bg-[#0645C4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0755E9] focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 sm:px-5 sm:text-sm"
          >
            {cartIsMutating ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <ShoppingBag size={17} strokeWidth={2} />
            )}
            <span>
              {!canPurchase
                ? "Out of Stock"
                : cartIsMutating
                  ? "Adding..."
                  : "Add to Cart"}
            </span>
          </motion.button>

          <motion.button
            type="button"
            disabled={!canPurchase || cartIsMutating}
            onClick={onBuyNow}
            whileTap={
              shouldReduceMotion || !canPurchase || cartIsMutating
                ? undefined
                : { scale: 0.98 }
            }
            className="inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-[#082B70] px-4 text-xs font-bold text-white shadow-xs transition hover:bg-[#062157] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#082B70] focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 sm:px-5 sm:text-sm"
          >
            <Zap size={17} />
            <span>Buy Now</span>
          </motion.button>
        </div>

        {whatsappPhoneNumber && (
          <button
            type="button"
            onClick={handleWhatsAppEnquiry}
            className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800 transition hover:border-emerald-300 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            <MessageCircle size={17} aria-hidden="true" />
            <span>Enquire on WhatsApp</span>
          </button>
        )}

        {!canPurchase && (
          <p className="mt-2.5 text-xs font-semibold text-red-600">
            This product variant is currently out of stock. Try selecting another option above.
          </p>
        )}
      </section>

      {/* Mobile Sticky Bottom Purchase Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E2E8F0] bg-white/95 px-3.5 py-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] shadow-[0_-6px_24px_rgba(8,43,112,0.10)] backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <div className="min-w-0 shrink-0">
            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-extrabold text-[#101828] tabular-nums">
                {formatPrice(sellingPrice)}
              </span>
              {mrp > sellingPrice && (
                <span className="text-[11px] text-[#64748B] line-through tabular-nums">
                  {formatPrice(mrp)}
                </span>
              )}
            </div>
            {discount > 0 ? (
              <p className="text-[10px] font-bold text-[#0755E9] tabular-nums">
                {discount}% OFF
              </p>
            ) : (
              <p className="text-[10px] font-semibold text-[#64748B]">
                {canPurchase ? "In Stock" : "Out of Stock"}
              </p>
            )}
          </div>

          <div className="flex min-w-0 flex-1 items-center gap-2">
            <button
              type="button"
              disabled={!canPurchase || cartIsMutating}
              onClick={handleAddToCart}
              className="inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#0755E9] bg-[#EFF6FF] px-3 text-xs font-bold text-[#0755E9] transition active:scale-[0.98] disabled:cursor-not-allowed disabled:border-[#E2E8F0] disabled:bg-slate-100 disabled:text-slate-400"
            >
              {cartIsMutating ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : (
                <ShoppingBag size={15} />
              )}
              <span className="truncate">
                {!canPurchase ? "Unavailable" : "Add to Cart"}
              </span>
            </button>

            <button
              type="button"
              disabled={!canPurchase || cartIsMutating}
              onClick={onBuyNow}
              className="inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0755E9] px-3 text-xs font-bold text-white shadow-xs transition active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              <Zap size={15} />
              <span className="truncate">Buy Now</span>
            </button>
          </div>
        </div>
      </div>

      <MiniCartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
      />
    </>
  );
}
