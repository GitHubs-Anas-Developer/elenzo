"use client";

import { Truck, ShieldCheck, RotateCcw, Headphones } from "lucide-react";

const highlights = [
  {
    id: "delivery",
    icon: Truck,
    title: "Fast & Reliable Dispatch",
    description: "Safe pan-India order shipping",
  },
  {
    id: "payment",
    icon: ShieldCheck,
    title: "Secure Checkout",
    description: "Protected Razorpay & COD payments",
  },
  {
    id: "returns",
    icon: RotateCcw,
    title: "Easy Returns",
    description: "Hassle-free support on eligible items",
  },
  {
    id: "support",
    icon: Headphones,
    title: "Dedicated Support",
    description: "Responsive ELENZO customer care",
  },
];

export default function ProductServiceHighlights() {
  return (
    <section
      aria-label="Service highlights"
      className="mt-5"
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {highlights.map(({ id, icon: Icon, title, description }) => (
          <div
            key={id}
            className="flex min-w-0 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-3 transition-colors hover:border-[#0755E9]/35 hover:bg-[#F8FAFC] sm:gap-3 sm:px-3.5"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#0755E9] sm:h-9 sm:w-9">
              <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
            </div>

            <div className="min-w-0">
              <h3 className="line-clamp-2 text-[11px] font-bold leading-4 text-[#101828] sm:text-xs">
                {title}
              </h3>
              <p className="mt-0.5 hidden text-[11px] leading-4 text-[#64748B] sm:line-clamp-2 sm:block">
                {description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}