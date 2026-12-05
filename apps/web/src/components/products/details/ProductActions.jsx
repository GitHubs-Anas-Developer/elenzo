"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ShoppingBag, Zap, LoaderCircle } from "lucide-react";
import MiniCartDrawer from "@/components/cart/MiniCartDrawer";

export default function ProductActions({
  onAddToCart,
  onBuyNow,
  cartIsMutating = false,
  canPurchase = false,
}) {
  const shouldReduceMotion = useReducedMotion();
  const [isCartOpen, setIsCartOpen] = useState(false);

  const handleAddToCart = async () => {
    const added = await onAddToCart?.();
    if (added) {
      setIsCartOpen(true);
    }
  };

  return (
    <>
      <section className="mt-5" aria-label="Purchase actions">
        <div className="flex items-stretch gap-2 sm:gap-3">
          <motion.button
            type="button"
            disabled={!canPurchase || cartIsMutating}
            onClick={handleAddToCart}
            whileTap={
              shouldReduceMotion || !canPurchase || cartIsMutating
                ? undefined
                : { scale: 0.98 }
            }
            className="inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0755E9] px-2.5 text-xs font-bold text-white shadow-[0_6px_16px_rgba(7,85,233,0.18)] transition hover:bg-[#0645C4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0755E9] focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 sm:gap-2 sm:px-5 sm:text-sm"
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
            className="inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#0755E9] bg-white px-2.5 text-xs font-bold text-[#0755E9] transition hover:bg-[#EFF6FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0755E9] focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:border-[#E2E8F0] disabled:bg-slate-100 disabled:text-slate-400 sm:gap-2 sm:px-5 sm:text-sm"
          >
            <Zap size={17} />
            <span>Buy Now</span>
          </motion.button>
        </div>

        {!canPurchase && (
          <p className="mt-2.5 text-xs font-semibold text-red-600">
            This product variant is currently out of stock. Try selecting another option above.
          </p>
        )}
      </section>

      <MiniCartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
      />
    </>
  );
}