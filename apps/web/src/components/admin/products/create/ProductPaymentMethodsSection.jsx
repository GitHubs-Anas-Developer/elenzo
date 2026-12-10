"use client";

import { Card, Switch } from "antd";
import { Banknote, CreditCard } from "lucide-react";

const paymentOptions = [
  {
    key: "cod",
    title: "Cash on Delivery (COD)",
    description: "Allow customers to pay when their order arrives.",
    icon: Banknote,
  },
  {
    key: "online",
    title: "Online Payment (Razorpay)",
    description: "Accept UPI, cards, and net banking through Razorpay.",
    icon: CreditCard,
  },
];

export default function ProductPaymentMethodsSection({
  value,
  onChange,
  disabled = false,
  error = "",
}) {
  const paymentMethods = {
    cod: value?.cod !== false,
    online: value?.online !== false,
  };

  const handleToggle = (key, checked) => {
    const otherKey = key === "cod" ? "online" : "cod";
    if (!checked && !paymentMethods[otherKey]) return;
    onChange?.({ ...paymentMethods, [key]: checked });
  };

  return (
    <Card
      className="!border-[#E2E8F0] shadow-xs"
      title={
        <div>
          <h2 className="!m-0 text-base font-bold text-[#101828]">
            Payment Availability
          </h2>
          <p className="mt-0.5 text-xs font-normal text-[#64748B]">
            Choose the payment methods customers can use for this product.
          </p>
        </div>
      }
    >
      <div className="space-y-3">
        {paymentOptions.map((option) => {
          const Icon = option.icon;
          const checked = paymentMethods[option.key];
          const otherKey = option.key === "cod" ? "online" : "cod";
          const lastEnabledMethod = checked && !paymentMethods[otherKey];

          return (
            <div
              key={option.key}
              className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 transition ${
                checked
                  ? "border-[#0755E9]/30 bg-[#EFF6FF]/40"
                  : "border-[#E2E8F0] bg-white"
              }`}
            >
              <div className="flex min-w-0 items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#0755E9]">
                  <Icon size={16} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#101828]">
                    {option.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#64748B]">
                    {option.description}
                  </p>
                </div>
              </div>
              <Switch
                checked={checked}
                disabled={disabled || lastEnabledMethod}
                onChange={(next) => handleToggle(option.key, next)}
                aria-label={option.title}
              />
            </div>
          );
        })}
      </div>

      <p className="mt-3 text-xs leading-relaxed text-[#64748B]">
        At least one payment method must stay enabled. Both can be enabled at the same time.
      </p>
      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </Card>
  );
}
