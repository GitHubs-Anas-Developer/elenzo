
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import adminCouponService from "@/services/adminCouponService";
import CouponForm from "@/components/admin/coupons/CouponForm";
import AdminPageHeader from "@/components/admin/layout/AdminPageHeader";

export default function CreateCouponPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (formData) => {
    try {
      setLoading(true);
      setError("");

      await adminCouponService.createCoupon(formData);

      router.push("/admin/coupons");
      router.refresh();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to create coupon. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Create New Coupon"
        subtitle="Create a new discount coupon for ELENZO customers."
        backHref="/admin/coupons"
        backLabel="Back to Coupons"
      />

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <CouponForm
        loading={loading}
        onSubmit={handleSubmit}
        onCancel={() => router.push("/admin/coupons")}
      />
    </div>
  );
}
