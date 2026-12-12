
"use client";

import {
  Banknote,
  CreditCard,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Truck,
  PackageCheck,
} from "lucide-react";

export default function ProductDeliveryCheck({ product = null }) {
  const shippingSummary =
    product?.shippingInfo?.trim() ||
    (product?.isFreeShipping
      ? "Free delivery · Estimated in 3–6 days"
      : "Estimated delivery in 3–6 days");

  const returnSummary =
    product?.returnPolicy?.trim() ||
    (product?.returnEligible === false
      ? "This product is not eligible for returns"
      : "7-day return support on eligible orders");

  const trustItems = [
    {
      icon: ShieldCheck,
      title: "Secure Payment",
      description: "Safe & secure checkout",
    },
    {
      icon: Banknote,
      title: "Cash on Delivery",
      description: "Where eligible",
    },
    {
      icon: RotateCcw,
      title: "Easy Returns",
      description: returnSummary,
    },
  ];

  return (
    <section className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white">

      {/* Delivery Header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-[#0755E9]">
            <Truck size={21} />
          </div>

          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Delivery Information
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Shipping & customer benefits
            </p>
          </div>
        </div>

        {product?.isFreeShipping && (
          <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
            Free Shipping
          </span>
        )}
      </div>

      {/* Shipping Details */}
      <div className="px-4 py-4 sm:px-5">
        <div className="flex items-center gap-3">
          <PackageCheck
            size={20}
            className="shrink-0 text-[#0755E9]"
          />

          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-500">
              Estimated Delivery
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {shippingSummary}
            </p>
          </div>
        </div>

        {/* Divider */}
        <div className="my-4 border-t border-dashed border-slate-200" />

        {/* Trust Features */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {trustItems.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex items-start gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-[#0755E9]">
                <Icon size={18} strokeWidth={1.8} />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900">
                  {title}
                </p>
                <p className="mt-1 text-[11px] leading-4 text-slate-500">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Payment Methods */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-5">
        <span className="text-xs font-semibold text-slate-600">
          Payment Options
        </span>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { icon: Smartphone, label: "UPI" },
            { icon: CreditCard, label: "Cards" },
            { icon: Banknote, label: "COD" },
          ].map(({ icon: Icon, label }) => (
            <span
              key={label}
              className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-semibold text-slate-600"
            >
              <Icon size={13} className="text-[#0755E9]" />
              {label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
