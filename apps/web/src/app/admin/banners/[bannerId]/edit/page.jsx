"use client";

import DynamicImage from "@/components/common/DynamicImage";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import Link from "next/link";
import { Alert, Button, Card, Input, InputNumber, Select, Spin, Switch } from "antd";
import { ImagePlus, Save } from "lucide-react";

import {
  fetchBannerById,
  updateBanner,
} from "@/store/thunks/bannerThunks";

import {
  fetchAdminCategories,
  fetchSubCategories,
} from "@/store/thunks/categoryThunks";
import AdminPageHeader from "@/components/admin/layout/AdminPageHeader";
import { AdminErrorState } from "@/components/admin/ui/AdminStateViews";

const { TextArea } = Input;

const fieldLabelClass =
  "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]";

const initialFormData = {
  title: "",
  subtitle: "",
  description: "",
  buttonText: "Shop Now",
  buttonLink: "/products",
  placement: "home",
  position: "hero",
  targetCategory: "",
  targetSubCategory: "",
  isActive: true,
  sortOrder: 0,
  startDate: "",
  endDate: "",
};

const getId = (value) => {
  if (!value) return "";
  return typeof value === "object" ? value._id || "" : value;
};

const formatDateTimeLocal = (date) => {
  if (!date) return "";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "";

  const offset = parsedDate.getTimezoneOffset() * 60000;

  return new Date(parsedDate.getTime() - offset)
    .toISOString()
    .slice(0, 16);
};

export default function EditBannerPage() {
  const { bannerId } = useParams();
  const router = useRouter();
  const dispatch = useDispatch();

  const {
    selectedBanner,
    detailLoading,
    submitting,
    error,
  } = useSelector((state) => state.banners);

  const {
    adminCategories,
    subCategories,
    subCategoriesLoading,
  } = useSelector((state) => state.categories);

  const [formData, setFormData] = useState(initialFormData);

  const [desktopImage, setDesktopImage] = useState(null);
  const [mobileImage, setMobileImage] = useState(null);

  const [desktopPreview, setDesktopPreview] = useState("");
  const [mobilePreview, setMobilePreview] = useState("");

  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (bannerId) {
      dispatch(fetchBannerById(bannerId));
    }

    dispatch(fetchAdminCategories({ parentCategory: "" }));
  }, [dispatch, bannerId]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!selectedBanner || selectedBanner._id !== bannerId) return;

    setFormData({
      title: selectedBanner.title || "",
      subtitle: selectedBanner.subtitle || "",
      description: selectedBanner.description || "",
      buttonText: selectedBanner.buttonText || "Shop Now",
      buttonLink: selectedBanner.buttonLink || "/products",

      placement: selectedBanner.placement || "home",
      position: selectedBanner.position || "hero",

      targetCategory: getId(selectedBanner.targetCategory),
      targetSubCategory: getId(selectedBanner.targetSubCategory),

      isActive: selectedBanner.isActive ?? true,
      sortOrder: selectedBanner.sortOrder ?? 0,

      startDate: formatDateTimeLocal(selectedBanner.startDate),
      endDate: formatDateTimeLocal(selectedBanner.endDate),
    });

    setDesktopPreview(selectedBanner.desktopImage || "");
    setMobilePreview(selectedBanner.mobileImage || "");

    setDesktopImage(null);
    setMobileImage(null);
  }, [selectedBanner, bannerId]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (
      formData.targetCategory &&
      (formData.placement === "categories" ||
        formData.placement === "subcategory")
    ) {
      dispatch(fetchSubCategories(formData.targetCategory));
    }
  }, [dispatch, formData.targetCategory, formData.placement]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormError("");
    setMessage("");

    setFormData((prev) => {
      const updated = {
        ...prev,
        [name]:
          type === "checkbox"
            ? checked
            : name === "sortOrder"
              ? Number(value)
              : value,
      };

      if (name === "placement") {
        if (value === "home" || value === "products") {
          updated.targetCategory = "";
          updated.targetSubCategory = "";
        }

        if (value === "categories") {
          updated.targetSubCategory = "";
        }
      }

      if (name === "targetCategory") {
        updated.targetSubCategory = "";
      }

      return updated;
    });
  };

  const handleImageChange = (e, type) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setFormError("Only JPEG, PNG and WEBP images are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFormError("Image size must be less than 5MB.");
      e.target.value = "";
      return;
    }

    setFormError("");
    setMessage("");

    const preview = URL.createObjectURL(file);

    if (type === "desktop") {
      if (desktopPreview.startsWith("blob:")) {
        URL.revokeObjectURL(desktopPreview);
      }

      setDesktopImage(file);
      setDesktopPreview(preview);
    } else {
      if (mobilePreview.startsWith("blob:")) {
        URL.revokeObjectURL(mobilePreview);
      }

      setMobileImage(file);
      setMobilePreview(preview);
    }

    e.target.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setFormError("");
    setMessage("");

    if (!formData.title.trim()) {
      setFormError("Banner title is required.");
      return;
    }

    if (formData.placement === "categories" && !formData.targetCategory) {
      setFormError("Please select a target category.");
      return;
    }

    if (
      formData.placement === "subcategory" &&
      (!formData.targetCategory || !formData.targetSubCategory)
    ) {
      setFormError("Please select both category and subcategory.");
      return;
    }

    if (
      formData.startDate &&
      formData.endDate &&
      new Date(formData.endDate) < new Date(formData.startDate)
    ) {
      setFormError("End date must be after the start date.");
      return;
    }

    try {
      const bannerData = {
        ...formData,

        title: formData.title.trim(),
        subtitle: formData.subtitle.trim(),
        description: formData.description.trim(),
        buttonText: formData.buttonText.trim(),
        buttonLink: formData.buttonLink.trim(),

        sortOrder: Number(formData.sortOrder),

        targetCategory: formData.targetCategory || null,
        targetSubCategory: formData.targetSubCategory || null,

        startDate: formData.startDate
          ? new Date(formData.startDate).toISOString()
          : null,

        endDate: formData.endDate
          ? new Date(formData.endDate).toISOString()
          : null,
      };

      await dispatch(
        updateBanner({
          bannerId,
          bannerData,
          files: {
            desktopImage,
            mobileImage,
          },
        }),
      ).unwrap();

      router.push("/admin/banners");
    } catch (err) {
      setFormError(
        typeof err === "string"
          ? err
          : err?.message || "Failed to update banner.",
      );
    }
  };

  if (detailLoading || !selectedBanner || selectedBanner._id !== bannerId) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          title="Edit Banner"
          subtitle="Update your promotional banner."
          backHref="/admin/banners"
          backLabel="Back to Banners"
        />
        {error ? (
          <AdminErrorState
            title="Unable to load banner"
            description={error}
            onRetry={() => bannerId && dispatch(fetchBannerById(bannerId))}
          />
        ) : (
          <Card className="!border-[#E2E8F0]">
            <div className="flex min-h-[260px] flex-col items-center justify-center gap-3">
              <Spin size="large" />
              <p className="text-sm text-[#64748B]">Loading banner details...</p>
            </div>
          </Card>
        )}
      </div>
    );
  }

  const categoryOptions = (adminCategories || []).map((category) => ({
    value: category._id,
    label: category.name,
  }));

  const subCategoryOptions = (subCategories || []).map((category) => ({
    value: category._id,
    label: category.name,
  }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Edit Banner"
        subtitle="Update your promotional banner."
        backHref="/admin/banners"
        backLabel="Back to Banners"
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card
          className="!border-[#E2E8F0]"
          title={
            <span className="text-base font-bold text-[#101828]">
              Banner Information
            </span>
          }
        >
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className={fieldLabelClass}>
                Title <span className="text-[#DC2626]">*</span>
              </label>

              <Input
                name="title"
                value={formData.title}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label className={fieldLabelClass}>Subtitle</label>

              <Input
                name="subtitle"
                value={formData.subtitle}
                onChange={handleChange}
              />
            </div>

            <div className="md:col-span-2">
              <label className={fieldLabelClass}>Description</label>

              <TextArea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={3}
              />
            </div>
          </div>
        </Card>

        <Card
          className="!border-[#E2E8F0]"
          title={
            <span className="text-base font-bold text-[#101828]">
              Banner Placement
            </span>
          }
        >
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className={fieldLabelClass}>
                Placement <span className="text-[#DC2626]">*</span>
              </label>

              <Select
                className="w-full"
                value={formData.placement}
                onChange={(value) =>
                  handleChange({ target: { name: "placement", value } })
                }
                options={[
                  { value: "home", label: "Home Page" },
                  { value: "products", label: "Products Page" },
                  { value: "categories", label: "Categories Page" },
                  { value: "subcategory", label: "Subcategory Page" },
                ]}
              />
            </div>

            <div>
              <label className={fieldLabelClass}>
                Position <span className="text-[#DC2626]">*</span>
              </label>

              <Select
                className="w-full"
                value={formData.position}
                onChange={(value) =>
                  handleChange({ target: { name: "position", value } })
                }
                options={[
                  { value: "hero", label: "Hero" },
                  { value: "top", label: "Top" },
                  { value: "middle", label: "Middle" },
                  { value: "bottom", label: "Bottom" },
                ]}
              />
            </div>

            {(formData.placement === "categories" ||
              formData.placement === "subcategory") && (
              <div>
                <label className={fieldLabelClass}>
                  Target Category <span className="text-[#DC2626]">*</span>
                </label>

                <Select
                  className="w-full"
                  placeholder="Select Category"
                  value={formData.targetCategory || undefined}
                  onChange={(value) =>
                    handleChange({
                      target: { name: "targetCategory", value: value || "" },
                    })
                  }
                  options={categoryOptions}
                />
              </div>
            )}

            {formData.placement === "subcategory" && (
              <div>
                <label className={fieldLabelClass}>
                  Target Subcategory <span className="text-[#DC2626]">*</span>
                </label>

                <Select
                  className="w-full"
                  placeholder={
                    subCategoriesLoading
                      ? "Loading subcategories..."
                      : "Select Subcategory"
                  }
                  value={formData.targetSubCategory || undefined}
                  loading={subCategoriesLoading}
                  disabled={!formData.targetCategory || subCategoriesLoading}
                  onChange={(value) =>
                    handleChange({
                      target: { name: "targetSubCategory", value: value || "" },
                    })
                  }
                  options={subCategoryOptions}
                />

                {!subCategoriesLoading &&
                  formData.targetCategory &&
                  subCategories.length === 0 && (
                    <p className="mt-2 text-xs text-[#D97706]">
                      No subcategories found.
                    </p>
                  )}
              </div>
            )}
          </div>
        </Card>

        <Card
          className="!border-[#E2E8F0]"
          title={
            <span className="text-base font-bold text-[#101828]">
              Banner Images
            </span>
          }
        >
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label className={fieldLabelClass}>Desktop Image</label>

              {desktopPreview && (
                <DynamicImage
                  src={desktopPreview}
                  alt="Desktop banner preview"
                  className="mb-3 h-40 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] object-cover"
                />
              )}

              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-sm font-medium text-[#475569] transition hover:border-[#0755E9] hover:text-[#0755E9]">
                <ImagePlus size={18} />
                Replace Desktop Image

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleImageChange(e, "desktop")}
                />
              </label>
            </div>

            <div>
              <label className={fieldLabelClass}>Mobile Image</label>

              {mobilePreview && (
                <DynamicImage
                  src={mobilePreview}
                  alt="Mobile banner preview"
                  className="mb-3 h-40 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] object-contain"
                />
              )}

              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-sm font-medium text-[#475569] transition hover:border-[#0755E9] hover:text-[#0755E9]">
                <ImagePlus size={18} />
                {mobilePreview ? "Replace Mobile Image" : "Upload Mobile Image"}

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleImageChange(e, "mobile")}
                />
              </label>
            </div>
          </div>

          <p className="mt-3 text-xs text-[#64748B]">
            JPEG, PNG or WEBP. Maximum 5MB per image. Existing images will remain if you do not replace them.
          </p>
        </Card>

        <Card
          className="!border-[#E2E8F0]"
          title={
            <span className="text-base font-bold text-[#101828]">
              Button Information
            </span>
          }
        >
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className={fieldLabelClass}>Button Text</label>

              <Input
                name="buttonText"
                value={formData.buttonText}
                onChange={handleChange}
              />
            </div>

            <div>
              <label className={fieldLabelClass}>Button Link</label>

              <Input
                name="buttonLink"
                value={formData.buttonLink}
                onChange={handleChange}
              />
            </div>
          </div>
        </Card>

        <Card
          className="!border-[#E2E8F0]"
          title={
            <span className="text-base font-bold text-[#101828]">
              Settings & Schedule
            </span>
          }
        >
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className={fieldLabelClass}>Sort Order</label>

              <InputNumber
                className="!w-full"
                min={0}
                value={formData.sortOrder}
                onChange={(val) =>
                  handleChange({
                    target: { name: "sortOrder", value: val ?? 0 },
                  })
                }
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 md:mt-5">
              <div>
                <p className="text-sm font-semibold text-[#101828]">
                  Active Banner
                </p>
                <p className="text-xs text-[#64748B]">
                  Show this banner on the storefront when scheduled
                </p>
              </div>
              <Switch
                checked={formData.isActive}
                onChange={(checked) =>
                  handleChange({
                    target: { name: "isActive", type: "checkbox", checked },
                  })
                }
              />
            </div>

            <div>
              <label className={fieldLabelClass}>Start Date</label>

              <input
                type="datetime-local"
                name="startDate"
                value={formData.startDate}
                onChange={handleChange}
                className="w-full"
              />
            </div>

            <div>
              <label className={fieldLabelClass}>End Date</label>

              <input
                type="datetime-local"
                name="endDate"
                value={formData.endDate}
                onChange={handleChange}
                min={formData.startDate || undefined}
                className="w-full"
              />
            </div>
          </div>
        </Card>

        {formError && <Alert type="error" showIcon title={formError} />}
        {message && <Alert type="success" showIcon title={message} />}

        <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
          <Link href="/admin/banners">
            <Button className="w-full sm:w-auto" disabled={submitting}>
              Cancel
            </Button>
          </Link>

          <Button
            type="primary"
            htmlType="submit"
            loading={submitting}
            icon={<Save size={16} />}
          >
            {submitting ? "Updating..." : "Update Banner"}
          </Button>
        </div>
      </form>
    </div>
  );
}
