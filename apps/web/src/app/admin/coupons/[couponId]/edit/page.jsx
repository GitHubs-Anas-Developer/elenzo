
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Alert, Card, Spin } from "antd";

import adminCouponService from "@/services/adminCouponService";
import CouponForm from "@/components/admin/coupons/CouponForm";
import AdminPageHeader from "@/components/admin/layout/AdminPageHeader";
import { AdminErrorState } from "@/components/admin/ui/AdminStateViews";

export default function EditCouponPage() {
  const router = useRouter();
  const params = useParams();
  const couponId = params.couponId;

  const [coupon, setCoupon] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCoupon = async () => {
      try {
        setLoading(true);
        setError("");

        const response =
          await adminCouponService.getCouponById(couponId);

        const data = response.data?.coupon;

        if (!data) {
          throw new Error("Coupon details not found.");
        }

        setCoupon(data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            err.message ||
            "Unable to load coupon.",
        );
      } finally {
        setLoading(false);
      }
    };

    if (couponId) {
      fetchCoupon();
    }
  }, [couponId]);

  const handleSubmit = async (formData) => {
    try {
      setSaving(true);
      setError("");

      await adminCouponService.updateCoupon(
        couponId,
        formData,
      );

      router.push("/admin/coupons");
      router.refresh();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to update coupon.",
      );
    } finally {
      setSaving(false);
    }
  };

  const formatDateTime = (date) => {
    if (!date) return "";

    const value = new Date(date);

    const localDate = new Date(
      value.getTime() - value.getTimezoneOffset() * 60000,
    );

    return localDate.toISOString().slice(0, 16);
  };

  const getInitialData = () => {
    if (!coupon) return undefined;

    return {
      code: coupon.code || "",
      description: coupon.description || "",
      discountType: coupon.discountType || "Percentage",
      discountValue: coupon.discountValue ?? "",
      minOrderAmount: coupon.minOrderAmount ?? 0,
      maxDiscountAmount: coupon.maxDiscountAmount ?? "",
      startDate: formatDateTime(coupon.startDate),
      expiryDate: formatDateTime(coupon.expiryDate),
      usageLimit: coupon.usageLimit ?? "",
      perUserLimit: coupon.perUserLimit ?? 1,
    };
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Edit Coupon"
        subtitle="Update coupon details and discount settings."
        backHref="/admin/coupons"
        backLabel="Back to Coupons"
      />

      {loading ? (
        <Card className="!border-[#E2E8F0]">
          <div className="flex min-h-64 flex-col items-center justify-center gap-3">
            <Spin size="large" />
            <p className="text-sm text-[#64748B]">Loading coupon details...</p>
          </div>
        </Card>
      ) : error && !coupon ? (
        <AdminErrorState
          title="Unable to load coupon"
          description={error}
        />
      ) : coupon ? (
        <>
          {error && <Alert type="error" showIcon title={error} />}

          <CouponForm
            key={coupon._id}
            initialData={getInitialData()}
            loading={saving}
            onSubmit={handleSubmit}
            onCancel={() => router.push("/admin/coupons")}
            submitLabel="Update Coupon"
          />
        </>
      ) : null}
    </div>
  );
}
