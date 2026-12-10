"use client";

import { useState } from "react";
import {
  Banknote,
  CreditCard,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Truck,
} from "lucide-react";

export default function ProductDeliveryCheck({ product = null }) {
  const [pincode, setPincode] = useState("");
  const [checkedPincode, setCheckedPincode] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    const value = pincode.trim();

    if (!/^[1-9]\d{5}$/.test(value)) {
      setCheckedPincode("");
      setError("Enter a valid 6-digit Indian pincode.");
      return;
    }

    setError("");
    setCheckedPincode(value);
  };

  const shippingSummary =
    product?.shippingInfo?.trim() ||
    (product?.isFreeShipping
      ? "Free shipping on this product · Estimated delivery in 3–6 Days"
      : "Estimated delivery in 3–6 Days across serviceable pincodes");

  const returnSummary =
    product?.returnPolicy?.trim() ||
    (product?.returnEligible === false
      ? "Not eligible for return on this item"
      : "7-day return support on eligible orders");

  return (
    <section
      aria-labelledby="delivery-check-title"
      className="mt-5 rounded-2xl border border-[#D7E7FF] bg-[#F8FAFF] p-4 sm:p-5"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#0755E9]">
          <MapPin size={19} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="delivery-check-title"
              className="text-sm font-bold text-[#082B70]"
            >
              Delivery &amp; Trust Information
            </h2>
            {product?.isFreeShipping && (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                Free Shipping
              </span>
            )}
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-[#0755E9]">
            <Truck size={15} className="shrink-0" aria-hidden="true" />
            <span>{shippingSummary}</span>
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
        <label className="sr-only" htmlFor="delivery-pincode">
          Delivery pincode
        </label>
        <input
          id="delivery-pincode"
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          value={pincode}
          onChange={(event) => {
            setPincode(event.target.value.replace(/\D/g, "").slice(0, 6));
            setCheckedPincode("");
            setError("");
          }}
          placeholder="Enter 6-digit pincode"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "delivery-pincode-error" : "delivery-pincode-note"}
          className="h-11 min-w-0 flex-1 rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#101828] outline-none transition placeholder:text-[#94A3B8] focus:border-[#0755E9] focus:ring-4 focus:ring-[#0755E9]/10"
        />
        <button
          type="submit"
          className="h-11 shrink-0 rounded-xl bg-[#0755E9] px-4 text-sm font-bold text-white transition hover:bg-[#0645C4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0755E9] focus-visible:ring-offset-2"
        >
          Check
        </button>
      </form>

      {error ? (
        <p
          id="delivery-pincode-error"
          role="alert"
          className="mt-2 text-xs font-medium text-red-600"
        >
          {error}
        </p>
      ) : checkedPincode ? (
        <p
          id="delivery-pincode-note"
          role="status"
          className="mt-2.5 text-xs leading-5 text-[#475569]"
        >
          Pincode {checkedPincode} format verified. Courier availability,
          delivery estimate, and COD eligibility are confirmed at checkout.
        </p>
      ) : (
        <p
          id="delivery-pincode-note"
          className="mt-2.5 text-xs leading-5 text-[#64748B]"
        >
          Serviceability and Cash on Delivery availability are confirmed with
          your address at checkout.
        </p>
      )}

      {/* Payment & Policy Trust Strip */}
      <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[#D7E7FF] pt-3.5 sm:grid-cols-2">
        <div className="flex items-center gap-2 text-xs font-medium text-[#101828]">
          <ShieldCheck size={15} className="shrink-0 text-[#0755E9]" />
          <span>Razorpay Secure · UPI · Cards</span>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-[#101828]">
          <Banknote size={15} className="shrink-0 text-[#0755E9]" />
          <span>Cash on Delivery (where eligible)</span>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-[#101828] sm:col-span-2">
          <RotateCcw size={15} className="shrink-0 text-[#0755E9]" />
          <span>{returnSummary}</span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#64748B]">
        <span className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-1">
          <Smartphone size={12} className="text-[#0755E9]" />
          UPI
        </span>
        <span className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-1">
          <CreditCard size={12} className="text-[#0755E9]" />
          Cards &amp; NetBanking
        </span>
        <span className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-1">
          <Banknote size={12} className="text-[#0755E9]" />
          COD
        </span>
      </div>
    </section>
  );
}
