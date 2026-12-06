"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Alert,
  App as AntdApp,
  Button,
  Card,
  Input,
  InputNumber,
  Select,
  Skeleton,
} from "antd";
import { Save } from "lucide-react";

import categoryService from "@/services/categoryService";
import adminProductService from "@/services/adminProductService";

import CategoryImageUpload from "@/components/admin/categories/CategoryImageUpload";
import AdminPageHeader from "@/components/admin/layout/AdminPageHeader";
import { AdminErrorState } from "@/components/admin/ui/AdminStateViews";

export default function EditCategoryPage() {
  const router = useRouter();
  const params = useParams();
  const categoryId = params.categoryId;
  const { notification } = AntdApp.useApp();

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    image: null,
    parentCategory: "",
    sortOrder: 0,
  });

  const [parentCategories, setParentCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCategoryData = async () => {
      try {
        setLoading(true);
        setError("");

        const [categoryResponse, parentResponse] = await Promise.all([
          categoryService.getCategoryById(categoryId),
          categoryService.getAdminCategories({
            isActive: true,
            parentCategory: "null",
          }),
        ]);

        const category = categoryResponse.data;

        setFormData({
          name: category.name || "",
          description: category.description || "",
          image: category.image?.url
            ? {
                url: category.image.url,
                publicId: category.image.publicId || "",
              }
            : null,
          parentCategory: category.parentCategory?._id
            ? category.parentCategory._id
            : category.parentCategory || "",
          sortOrder: category.sortOrder ?? 0,
        });

        setParentCategories(
          (parentResponse.data || []).filter((item) => item._id !== categoryId),
        );
      } catch (err) {
        setError(err.response?.data?.message || "Failed to fetch category");
      } finally {
        setLoading(false);
      }
    };

    if (categoryId) {
      fetchCategoryData();
    }
  }, [categoryId]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim() || formData.name.trim().length < 2) {
      setError("Category name must be at least 2 characters.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      let imageData = formData.image;

      if (imageData instanceof File) {
        setUploading(true);
        const response = await adminProductService.uploadImages(
          [imageData],
          "categories",
        );
        imageData = response.data?.[0];

        if (!imageData?.url || !imageData?.publicId) {
          throw new Error("Image upload response is invalid");
        }
        setUploading(false);
      }

      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        image: imageData || undefined,
        parentCategory: formData.parentCategory || null,
        sortOrder: Number(formData.sortOrder || 0),
      };

      await categoryService.updateCategory(categoryId, payload);
      notification.success({
        message: "Category Updated",
        description: `"${payload.name}" changes have been saved.`,
      });
      router.push("/admin/categories");
      router.refresh();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to update category",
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
          title="Edit Category"
          subtitle="Loading category details..."
          backHref="/admin/categories"
          backLabel="Back to Categories"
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
          title="Edit Category"
          backHref="/admin/categories"
          backLabel="Back to Categories"
        />
        <AdminErrorState title="Unable to load category" description={error} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Edit Category"
        subtitle="Update category details, hierarchy, and imagery."
        backHref="/admin/categories"
        backLabel="Back to Categories"
      />

      {error && <Alert type="error" showIcon title={error} />}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <Card className="!border-[#E2E8F0]" title="Basic Information">
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
                    Category Name *
                  </label>
                  <Input
                    value={formData.name}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, name: e.target.value }))
                    }
                    maxLength={100}
                    placeholder="e.g. Mobile Accessories"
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
                    rows={4}
                    maxLength={500}
                    showCount
                    placeholder="Enter category description..."
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
                      Parent Category
                    </label>
                    <Select
                      className="w-full"
                      value={formData.parentCategory || ""}
                      onChange={(value) =>
                        setFormData((prev) => ({
                          ...prev,
                          parentCategory: value,
                        }))
                      }
                      options={[
                        { value: "", label: "None (Main Category)" },
                        ...parentCategories.map((category) => ({
                          value: category._id,
                          label: category.name,
                        })),
                      ]}
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
                      Sort Order
                    </label>
                    <InputNumber
                      className="!w-full"
                      min={0}
                      value={formData.sortOrder}
                      onChange={(val) =>
                        setFormData((prev) => ({
                          ...prev,
                          sortOrder: Number(val ?? 0),
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-4">
            <CategoryImageUpload
              image={formData.image}
              onImageChange={(file) =>
                setFormData((prev) => ({ ...prev, image: file }))
              }
              onImageRemove={() =>
                setFormData((prev) => ({ ...prev, image: null }))
              }
            />
          </div>
        </div>

        <Card className="!border-[#E2E8F0]">
          <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
            <Button
              onClick={() => router.push("/admin/categories")}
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
              {uploading ? "Uploading Image..." : "Save Changes"}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
