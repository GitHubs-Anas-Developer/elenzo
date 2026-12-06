"use client";

import DynamicImage from "@/components/common/DynamicImage";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { Alert, Button, Card, Input, InputNumber, Select, Switch } from "antd";
import { ImagePlus, Save, X } from "lucide-react";

import { createBanner } from "@/store/thunks/bannerThunks";
import AdminPageHeader from "@/components/admin/layout/AdminPageHeader";
import {
  fetchAdminCategories,
  fetchSubCategories,
} from "@/store/thunks/categoryThunks";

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

function ImageUpload({ label, file, onChange, required = false }) {
  const [preview, setPreview] = useState("");

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  return (
    <div>
      <label className={fieldLabelClass}>
        {label} {required && <span className="text-[#DC2626]">*</span>}
      </label>

      <div className="relative flex min-h-48 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] transition hover:border-[#0755E9]">
        {preview ? (
          <>
            <DynamicImage
              src={preview}
              alt={label}
              className="h-48 w-full object-contain p-2"
            />

            <Button
              type="default"
              danger
              shape="circle"
              size="small"
              onClick={() => {
                setPreview("");
                onChange(null);
              }}
              className="!absolute !right-3 !top-3 shadow-sm"
              aria-label="Remove image"
              icon={<X size={15} />}
            />
          </>
        ) : (
          <label className="flex w-full cursor-pointer flex-col items-center justify-center p-6 text-center">
            <ImagePlus size={32} className="mb-3 text-[#94A3B8]" />

            <span className="text-sm font-semibold text-[#101828]">
              Click to upload image
            </span>

            <span className="mt-1 text-xs text-[#64748B]">
              JPG, PNG or WEBP (Max 5MB)
            </span>

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required={required && !file}
              className="hidden"
              onChange={(e) => {
                const nextFile = e.target.files?.[0] || null;
                setPreview(nextFile ? URL.createObjectURL(nextFile) : "");
                onChange(nextFile);
                e.target.value = "";
              }}
            />
          </label>
        )}
      </div>
    </div>
  );
}

function SelectField({
  label,
  value,
  onValueChange,
  options,
  required = false,
  disabled = false,
  loading = false,
  placeholder = "Select option",
}) {
  return (
    <div>
      <label className={fieldLabelClass}>
        {label} {required && <span className="text-[#DC2626]">*</span>}
      </label>

      <Select
        className="w-full"
        value={value || undefined}
        onChange={onValueChange}
        disabled={disabled}
        loading={loading}
        placeholder={placeholder}
        options={options}
      />
    </div>
  );
}

export default function CreateBannerPage() {
  const router = useRouter();
  const dispatch = useDispatch();

  const submitting = useSelector((state) => state.banners.submitting);
  const reduxError = useSelector((state) => state.banners.error);

  const mainCategories = useSelector(
    (state) => state.categories.adminCategories,
  );
  const subCategories = useSelector(
    (state) => state.categories.subCategories,
  );
  const subCategoriesLoading = useSelector(
    (state) => state.categories.subCategoriesLoading,
  );

  const [formData, setFormData] = useState(initialFormData);
  const [desktopImage, setDesktopImage] = useState(null);
  const [mobileImage, setMobileImage] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    dispatch(fetchAdminCategories({ parentCategory: "" }));
  }, [dispatch]);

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

    setError("");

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

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!desktopImage) {
      setError("Please select a desktop banner image");
      return;
    }

    if (desktopImage.size > 5 * 1024 * 1024) {
      setError("Desktop image must be smaller than 5MB");
      return;
    }

    if (mobileImage && mobileImage.size > 5 * 1024 * 1024) {
      setError("Mobile image must be smaller than 5MB");
      return;
    }

    if (
      formData.placement === "subcategory" &&
      (!formData.targetCategory || !formData.targetSubCategory)
    ) {
      setError("Please select both category and subcategory");
      return;
    }

    if (formData.placement === "categories" && !formData.targetCategory) {
      setError("Please select a category");
      return;
    }

    try {
      setError("");

      const bannerData = {
        title: formData.title.trim(),
        subtitle: formData.subtitle.trim(),
        description: formData.description.trim(),
        buttonText: formData.buttonText.trim(),
        buttonLink: formData.buttonLink.trim(),

        placement: formData.placement,
        position: formData.position,

        targetCategory: formData.targetCategory || null,
        targetSubCategory: formData.targetSubCategory || null,

        isActive: formData.isActive,
        sortOrder: formData.sortOrder,

        startDate: formData.startDate
          ? new Date(formData.startDate).toISOString()
          : "",

        endDate: formData.endDate
          ? new Date(formData.endDate).toISOString()
          : "",
      };

      await dispatch(
        createBanner({
          bannerData,
          files: {
            desktopImage,
            mobileImage,
          },
        }),
      ).unwrap();

      router.push("/admin/banners");
      router.refresh();
    } catch (err) {
      setError(
        typeof err === "string"
          ? err
          : err?.message || "Failed to create banner",
      );
    }
  };

  const categoryOptions = (mainCategories || []).map((category) => ({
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
        title="Create Banner"
        subtitle="Add a promotional banner to ELENZO."
        backHref="/admin/banners"
        backLabel="Back to Banners"
      />

      {(error || reduxError) && (
        <Alert type="error" showIcon title={error || reduxError} />
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card
          className="!border-[#E2E8F0]"
          title={
            <span className="text-base font-bold text-[#101828]">
              Basic Information
            </span>
          }
        >
          <div className="space-y-4">
            <div>
              <label className={fieldLabelClass}>
                Banner Title <span className="text-[#DC2626]">*</span>
              </label>

              <Input
                name="title"
                value={formData.title}
                onChange={handleChange}
                required
                minLength={1}
                maxLength={150}
                placeholder="e.g. Upgrade Your Mobile Experience"
              />
            </div>

            <div>
              <label className={fieldLabelClass}>Subtitle</label>

              <Input
                name="subtitle"
                value={formData.subtitle}
                onChange={handleChange}
                placeholder="e.g. Premium Accessories at Best Prices"
              />
            </div>

            <div>
              <label className={fieldLabelClass}>Description</label>

              <TextArea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={4}
                placeholder="Enter banner description..."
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
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField
              label="Placement"
              value={formData.placement}
              onValueChange={(value) =>
                handleChange({ target: { name: "placement", value } })
              }
              required
              options={[
                { value: "home", label: "Home Page" },
                { value: "products", label: "Products Page" },
                { value: "categories", label: "Categories Page" },
                { value: "subcategory", label: "Subcategory Page" },
              ]}
            />

            <SelectField
              label="Position"
              value={formData.position}
              onValueChange={(value) =>
                handleChange({ target: { name: "position", value } })
              }
              required
              options={[
                { value: "hero", label: "Hero" },
                { value: "top", label: "Top" },
                { value: "middle", label: "Middle" },
                { value: "bottom", label: "Bottom" },
              ]}
            />

            {(formData.placement === "categories" ||
              formData.placement === "subcategory") && (
              <SelectField
                label="Target Category"
                value={formData.targetCategory}
                onValueChange={(value) =>
                  handleChange({
                    target: { name: "targetCategory", value: value || "" },
                  })
                }
                required
                placeholder="Select Category"
                options={categoryOptions}
              />
            )}

            {formData.placement === "subcategory" && (
              <div>
                <SelectField
                  label="Target Subcategory"
                  value={formData.targetSubCategory}
                  onValueChange={(value) =>
                    handleChange({
                      target: { name: "targetSubCategory", value: value || "" },
                    })
                  }
                  required
                  loading={subCategoriesLoading}
                  disabled={!formData.targetCategory || subCategoriesLoading}
                  placeholder={
                    subCategoriesLoading
                      ? "Loading subcategories..."
                      : "Select Subcategory"
                  }
                  options={subCategoryOptions}
                />

                {!subCategoriesLoading &&
                  formData.targetCategory &&
                  subCategories.length === 0 && (
                    <p className="mt-2 text-xs text-[#D97706]">
                      No subcategories found for this category.
                    </p>
                  )}
              </div>
            )}
          </div>

          <p className="mt-4 text-xs text-[#64748B]">
            Select where this banner should appear on the ELENZO website.
          </p>
        </Card>

        <Card
          className="!border-[#E2E8F0]"
          title={
            <div className="py-0.5">
              <h2 className="!m-0 text-base font-bold text-[#101828]">
                Banner Images
              </h2>
              <p className="mt-0.5 text-xs font-normal text-[#64748B]">
                Upload separate images for desktop and mobile screens.
              </p>
            </div>
          }
        >
          <div className="grid gap-6 md:grid-cols-2">
            <ImageUpload
              label="Desktop Banner Image"
              file={desktopImage}
              onChange={setDesktopImage}
              required
            />

            <ImageUpload
              label="Mobile Banner Image"
              file={mobileImage}
              onChange={setMobileImage}
            />
          </div>
        </Card>

        <Card
          className="!border-[#E2E8F0]"
          title={
            <span className="text-base font-bold text-[#101828]">
              Button Information
            </span>
          }
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className={fieldLabelClass}>Button Text</label>

              <Input
                name="buttonText"
                value={formData.buttonText}
                onChange={handleChange}
                placeholder="Shop Now"
              />
            </div>

            <div>
              <label className={fieldLabelClass}>Button Link</label>

              <Input
                name="buttonLink"
                value={formData.buttonLink}
                onChange={handleChange}
                placeholder="/products"
              />
            </div>
          </div>
        </Card>

        <Card
          className="!border-[#E2E8F0]"
          title={
            <span className="text-base font-bold text-[#101828]">
              Display Settings
            </span>
          }
        >
          <div className="grid gap-5 sm:grid-cols-2">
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

            <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 sm:mt-5">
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

        <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
          <Button
            onClick={() => router.push("/admin/banners")}
            disabled={submitting}
          >
            Cancel
          </Button>

          <Button
            type="primary"
            htmlType="submit"
            loading={submitting}
            icon={<Save size={16} />}
          >
            {submitting ? "Creating Banner..." : "Create Banner"}
          </Button>
        </div>
      </form>
    </div>
  );
}
