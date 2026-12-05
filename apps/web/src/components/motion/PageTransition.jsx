"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";

const transition = {
  duration: 0.22,
  ease: [0.22, 1, 0.36, 1],
};

export default function PageTransition({ children }) {
  const pathname = usePathname() || "/";
  const shouldReduceMotion = useReducedMotion();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={
          shouldReduceMotion
            ? { opacity: 1, y: 0 }
            : { opacity: 0, y: -4 }
        }
        transition={{ ...transition, duration: shouldReduceMotion ? 0 : 0.22 }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
