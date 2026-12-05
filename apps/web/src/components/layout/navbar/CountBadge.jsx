"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export default function CountBadge({ count }) {
  const shouldReduceMotion = useReducedMotion();
  if (!count || count <= 0) return null;

  const displayCount = count > 99 ? "99+" : count;

  return (
    <span
      className="absolute -right-1.5 -top-1.5 flex h-[19px] min-w-[19px] items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[10px] font-bold leading-none text-white shadow-sm"
      aria-label={`${count} items`}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={displayCount}
          initial={
            shouldReduceMotion ? false : { opacity: 0, scale: 0.75, y: -3 }
          }
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={
            shouldReduceMotion
              ? undefined
              : { opacity: 0, scale: 0.75, y: 3 }
          }
          transition={{ duration: shouldReduceMotion ? 0 : 0.16 }}
          aria-hidden="true"
        >
          {displayCount}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
