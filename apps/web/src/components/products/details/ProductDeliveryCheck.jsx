"use client";

import { useState } from "react";
import { MapPin, Truck, ShieldCheck } from "lucide-react";

export default function ProductDeliveryCheck() {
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
          <h2
            id="delivery-check-title"
            className="text-sm font-bold text-[#082B70]"
          >
            Delivery information
          </h2>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-[#0755E9]">
            <Truck size={15} aria-hidden="true" />
            Delivery in 3–6 Days
          </p>
          <p className="mt-1 text-xs leading-5 text-[#64748B]">
            Enter your pincode to verify its format.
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
          placeholder="6-digit pincode"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "delivery-pincode-error" : "delivery-pincode-note"}
          className="h-11 min-w-0 flex-1 rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#101828] outline-none transition placeholder:text-[#94A3B8] focus:border-[#0755E9] focus:ring-4 focus:ring-[#0755E9]/10"
        />
        <button
          type="submit"
          className="h-11 shrink-0 rounded-xl bg-[#0755E9] px-4 text-sm font-bold text-white transition hover:bg-[#0645C4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0755E9] focus-visible:ring-offset-2"
        >
          Verify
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
          className="mt-3 text-xs leading-5 text-[#475569]"
        >
          Pincode {checkedPincode} format verified. Courier availability,
          delivery estimate and COD eligibility are confirmed with your full
          address at checkout.
        </p>
      ) : (
        <p
          id="delivery-pincode-note"
          className="mt-3 text-xs leading-5 text-[#64748B]"
        >
          <Truck size={14} className="mr-1 inline-block" aria-hidden="true" />
          Pincode serviceability and COD eligibility are confirmed at checkout.
          <span className="ml-1 inline-flex items-center gap-1">
            <ShieldCheck size={13} aria-hidden="true" />
            Secure payment and COD options at checkout.
          </span>
        </p>
      )}
    </section>
  );
}
