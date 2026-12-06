"use client";

import DynamicImage from "@/components/common/DynamicImage";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Alert, App as AntdApp, Button, Card, Input, Skeleton, Switch } from "antd";
import { ImagePlus, Save, X } from "lucide-react";

import brandService from "@/services/brandService";
import adminProductService from "@/services/adminProductService";
import AdminPageHeader from "@/components/admin/layout/AdminPageHeader";
import { AdminErrorState } from "@/components/admin/ui/AdminStateViews";

export default function EditBrandPage() {
  const router = useRouter();
  const params = useParams();
  const brandId = params.brandId;
  const { notification } = AntdApp.useApp();

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    logo: null,
    isActive: true,
  });

  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchBrand = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await brandService.getBrandById(brandId);
        const brand = response.data;

        setFormData({
          name: brand.name || "",
          description: brand.description || "",
          logo: brand.logo?.url
            ? {
                url: brand.logo.url,
                publicId: brand.logo.publicId || "",
              }
            : null,
          isActive: brand.isActive ?? true,
        });

        setPreview(brand.logo?.url || "");
      } catch (err) {
        setError(err.response?.data?.message || "Failed to fetch brand");
      } finally {
        setLoading(false);
      }
    };

    if (brandId) {
      fetchBrand();
    }
  }, [brandId]);

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Logo size cannot exceed 5MB");
      return;
    }

    setError("");
    setFormData((prev) => ({ ...prev, logo: file }));
    setPreview(URL.createObjectURL(file));
    e.target.value = "";
  };

  const handleLogoRemove = () => {
    setFormData((prev) => ({ ...prev, logo: null }));
    setPreview("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      setError("Brand name is required");
      return;
    }

    try {
      setSaving(true);
      setError("");

      let logoData = formData.logo;

      if (logoData instanceof File) {
        setUploading(true);
        const response = await adminProductService.uploadImages(
          [logoData],
          "brands",
        );
        logoData = response.data?.[0];

        if (!logoData?.url || !logoData?.publicId) {
          throw new Error("Logo upload response is invalid");
        }
        setUploading(false);
      }

      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        logo: logoData || { url: "", publicId: "" },
        isActive: formData.isActive,
      };

      await brandService.updateBrand(brandId, payload);
      notification.success({
        message: "Brand Updated",
        description: `"${payload.name}" has been updated.`,
      });
      router.push("/admin/brands");
      router.refresh();
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || "Failed to update brand",
      );
    } finally {
      setSaving(false);
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          title="Edit Brand"
          subtitle="Loading brand details..."
          backHref="/admin/brands"
          backLabel="Back to Brands"
        />
        <Card className="!border-[#E2E8F0]">
          <Skeleton active paragraph={{ rows: 6 }} />
        </Card>
      </div>
    );
  }

  if (error && !formData.name) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          title="Edit Brand"
          backHref="/admin/brands"
          backLabel="Back to Brands"
        />
        <AdminErrorState title="Unable to load brand" description={error} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Edit Brand"
        subtitle="Update brand information, logo, and availability."
        backHref="/admin/brands"
        backLabel="Back to Brands"
      />

      {error && <Alert type="error" showIcon title={error} />}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <Card className="!border-[#E2E8F0]" title="Brand Details">
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
                    Brand Name *
                  </label>
                  <Input
                    value={formData.name}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="e.g. Apple, Samsung, Sony"
                    maxLength={100}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
                    Description
                  </label>
                  <Input.TextArea
                    value={formData.description}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Enter brand description..."
                    rows={4}
                    maxLength={500}
                    showCount
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <div>
                    <p className="text-sm font-semibold text-[#101828]">
                      Brand Status
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      Control whether this brand is active and visible in the store.
                    </p>
                  </div>
                  <Switch
                    checked={formData.isActive}
                    onChange={(checked) =>
                      setFormData((prev) => ({ ...prev, isActive: checked }))
                    }
                  />
                </div>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-4">
            <Card className="!border-[#E2E8F0]" title="Brand Logo">
              {preview ? (
                <div className="relative mx-auto flex h-44 w-full max-w-[220px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <DynamicImage
                    src={preview}
                    alt="Brand logo preview"
                    className="h-full w-full object-contain"
                  />
                  <button
                    type="button"
                    onClick={handleLogoRemove}
                    className="absolute -right-2 -top-2 rounded-full bg-red-600 p-1.5 text-white shadow hover:bg-red-700"
                    aria-label="Remove logo"
                  >
                    <X size={15} />
                  </button>
                </div>
              ) : (
                <label className="flex h-44 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-center transition hover:border-[#0755E9] hover:bg-[#EFF6FF]/60">
                  <ImagePlus size={28} className="text-[#94A3B8]" />
                  <span className="mt-2 text-sm font-semibold text-[#101828]">
                    Choose Brand Logo
                  </span>
                  <span className="mt-1 text-xs text-[#64748B]">
                    PNG, JPG, WEBP (Max 5MB)
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    className="hidden"
                  />
                </label>
              )}
            </Card>
          </div>
        </div>

        <Card className="!border-[#E2E8F0]">
          <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
            <Button
              onClick={() => router.push("/admin/brands")}
              disabled={saving || uploading}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={saving || uploading}
              icon={<Save size={15} />}
            >
              {uploading ? "Uploading Logo..." : "Save Changes"}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
