"use client";

import { useState } from "react";
import { CreditCard, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import paymentService from "@/services/paymentService";
import { loadRazorpayScript } from "@/lib/razorpayCheckout.mjs";

export default function RetryPaymentButton({
  orderId,
  onPaymentUpdated,
  className = "",
}) {
  const [retrying, setRetrying] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleRetry = async () => {
    if (!orderId || retrying) return;

    setRetrying(true);
    setErrorMessage("");
    let checkoutOpened = false;

    try {
      const response = await paymentService.retryPayment(orderId);
      const payment = response?.data || {};

      if (!response?.success) {
        throw new Error(response?.message || "Unable to retry this payment.");
      }

      if (payment.alreadyPaid) {
        toast.success("Payment is already confirmed.");
        await onPaymentUpdated?.();
        return;
      }

      if (!payment.razorpayOrderId || !payment.keyId) {
        throw new Error("Payment retry details are unavailable. Please refresh.");
      }

      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded || !window.Razorpay) {
        throw new Error("Unable to load secure checkout. Please try again.");
      }

      const checkout = new window.Razorpay({
        key: payment.keyId,
        amount: payment.amount,
        currency: payment.currency,
        name: "ELENZO",
        description: "ELENZO Order Payment",
        order_id: payment.razorpayOrderId,
        handler: async (gatewayResponse) => {
          try {
            const verification = await paymentService.verifyPayment({
              razorpay_order_id: gatewayResponse.razorpay_order_id,
              razorpay_payment_id: gatewayResponse.razorpay_payment_id,
              razorpay_signature: gatewayResponse.razorpay_signature,
            });

            if (!verification?.success) {
              throw new Error(
                verification?.message || "Payment verification is pending.",
              );
            }

            toast.success("Payment completed successfully.");
            await onPaymentUpdated?.();
          } catch (error) {
            const message =
              error?.response?.data?.message ||
              error?.message ||
              "Payment status is being confirmed. Refresh this order shortly.";
            setErrorMessage(message);
            toast.error(message);
          } finally {
            setRetrying(false);
          }
        },
        modal: {
          ondismiss: () => {
            setRetrying(false);
            setErrorMessage("Payment was not completed. You can safely retry.");
          },
        },
        theme: { color: "#0755E9" },
      });

      checkout.on("payment.failed", (gatewayError) => {
        const message =
          gatewayError?.error?.description ||
          "Payment failed. Verify the payment status before retrying.";
        setRetrying(false);
        setErrorMessage(message);
        toast.error(message);
        void onPaymentUpdated?.();
      });

      checkout.open();
      checkoutOpened = true;
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Unable to retry this payment. Please try again.";
      setErrorMessage(message);
      toast.error(message);
    } finally {
      if (!checkoutOpened) setRetrying(false);
    }
  };

  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <button
        type="button"
        onClick={handleRetry}
        disabled={retrying}
        className="inline-flex min-h-9 items-center justify-center gap-2 rounded-xl border border-[#0755E9]/25 bg-[#EFF6FF] px-4 py-2 text-xs font-bold text-[#0755E9] transition hover:border-[#0755E9] hover:bg-[#0755E9] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0755E9] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {retrying ? (
          <RefreshCw size={14} className="animate-spin" aria-hidden="true" />
        ) : (
          <CreditCard size={14} aria-hidden="true" />
        )}
        <span>{retrying ? "Checking Payment…" : "Retry Payment"}</span>
      </button>
      {errorMessage && (
        <p role="status" className="text-xs leading-5 text-[#64748B]">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
