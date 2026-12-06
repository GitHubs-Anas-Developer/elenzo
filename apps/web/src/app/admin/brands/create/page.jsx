"use client";

import DynamicImage from "@/components/common/DynamicImage";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, App as AntdApp, Button, Card, Input, Switch } from "antd";
import { ImagePlus, Save, X } from "lucide-react";

import brandService from "@/services/brandService";
import adminProductService from "@/services/adminProductService";
import AdminPageHeader from "@/components/admin/layout/AdminPageHeader";

export default function CreateBrandPage() {
  const router = useRouter();
  const { notification } = AntdApp.useApp();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [logo, setLogo] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogoChange = (event) => {
    const file = event.target.files?.[0];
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
    setLogo(file);
    setPreview(URL.createObjectURL(file));
  };

  const removeLogo = () => {
    if (preview) URL.revokeObjectURL(preview);
    setLogo(null);
    setPreview("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!name.trim()) {
      setError("Brand name is required");
      return;
    }

    try {
      setLoading(true);
      setError("");

      let logoData = { url: "", publicId: "" };

      if (logo) {
        const uploadResponse = await adminProductService.uploadImages(
          [logo],
          "brands",
        );
        const uploadedImage = uploadResponse.data?.[0];

        if (!uploadedImage?.url) {
          throw new Error("Brand logo upload failed");
        }

        logoData = {
          url: uploadedImage.url,
          publicId: uploadedImage.publicId || "",
        };
      }

      await brandService.createBrand({
        name: name.trim(),
        description: description.trim(),
        logo: logoData,
        isActive,
      });

      notification.success({
        message: "Brand Created",
        description: `"${name.trim()}" has been added to your brands.`,
      });
      router.push("/admin/brands");
      router.refresh();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to create brand",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Create Brand"
        subtitle="Add a new verified gadget or electronics brand to ELENZO."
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
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Apple, Samsung, Sony"
                    maxLength={100}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
                    Description
                  </label>
                  <Input.TextArea
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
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
                  <Switch checked={isActive} onChange={setIsActive} />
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
                    onClick={removeLogo}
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
            <Button onClick={() => router.push("/admin/brands")} disabled={loading}>
              Cancel
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              icon={<Save size={15} />}
            >
              Create Brand
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
