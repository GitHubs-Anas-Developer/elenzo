
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Alert, App as AntdApp, Button, Card, Spin } from "antd";

import adminProductService from "@/services/adminProductService";
import categoryService from "@/services/categoryService";
import brandService from "@/services/brandService";
import useAdminProduct from "@/hooks/useAdminProduct";
import { useDispatch } from "react-redux";
import { updateProduct as updateProductThunk } from "@/store/thunks/productThunks";

import ProductBasicInformation from "@/components/admin/products/create/ProductBasicInformation";
import ProductImagesSection from "@/components/admin/products/create/ProductImagesSection";
import ProductHighlightsSection from "@/components/admin/products/create/ProductHighlightsSection";
import ProductSpecifications from "@/components/admin/products/create/ProductSpecifications";
import ProductVariantsSection from "@/components/admin/products/create/ProductVariantsSection";
import ProductStatusSection from "@/components/admin/products/create/ProductStatusSection";
import ProductPaymentMethodsSection from "@/components/admin/products/create/ProductPaymentMethodsSection";
import ProductFormActions from "@/components/admin/products/create/ProductFormActions";
import AdminPageHeader from "@/components/admin/layout/AdminPageHeader";
import {
  createEmptyHighlight,
  createEmptySpecificationGroup,
  flattenSpecificationGroups,
  hydrateHighlights,
  hydrateSpecificationGroups,
  moveArrayItem,
  serializeHighlights,
  serializeSpecificationGroups,
} from "@/components/admin/products/create/productStructureHelpers";

const initialFormData = {
  name: "",
  brand: "",
  category: "",
  shortDescription: "",
  description: "",
  isActive: true,
  isFeatured: false,
  isNewArrival: false,
  paymentMethods: { cod: true, online: true },
  seoTitle: "",
  seoDescription: "",
  seoKeywords: "",
  hsnCode: "",
  gstRate: "",
  isTaxable: true,
  weight: "",
  length: "",
  width: "",
  height: "",
  warranty: "",
  boxContents: [],
  manufacturer: "",
  countryOfOrigin: "",
  returnPolicy: "",
  shippingInfo: "",
  returnEligible: true,
  isFreeShipping: false,
};

const initialVariant = {
  sku: "",
  mrp: "",
  sellingPrice: "",
  stock: 0,
  lowStockThreshold: 5,
  attributes: [{ key: "", value: "" }],
  images: [],
  isActive: true,
  isDefault: true,
};

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params.productId;
  const dispatch = useDispatch();
  const { message } = AntdApp.useApp();

  const {
    product,
    loading: productLoading,
    error: productError,
  } = useAdminProduct(productId);

  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  const [brands, setBrands] = useState([]);
  const [brandsLoading, setBrandsLoading] = useState(true);

  const [formData, setFormData] = useState(initialFormData);
  const [thumbnail, setThumbnail] = useState(null);
  const [galleryImages, setGalleryImages] = useState([]);

  const [highlights, setHighlights] = useState([]);
  const [specificationGroups, setSpecificationGroups] = useState([
    createEmptySpecificationGroup("General"),
  ]);

  const [variants, setVariants] = useState([initialVariant]);

  const [initializing, setInitializing] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Load categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await categoryService.getCategories();

        setCategories(response.data || []);
      } catch (err) {
        console.error("Category Error:", err);

        setError(
          err.response?.data?.message ||
            "Unable to load categories.",
        );
      } finally {
        setCategoriesLoading(false);
      }
    };

    fetchCategories();
  }, []);

  // Load active brands and preserve the current product brand
  useEffect(() => {
    if (productLoading) return;

    const fetchBrands = async () => {
      try {
        setBrandsLoading(true);

        const response = await brandService.getBrands({
          isActive: true,
        });

        const activeBrands = response.data || [];

        // Keep the existing brand available even if it is inactive.
        const currentBrand = product?.brand;

        const currentBrandExists = activeBrands.some(
          (brand) =>
            brand.name.toLowerCase() ===
            String(currentBrand || "").toLowerCase(),
        );

        if (currentBrand && !currentBrandExists) {
          activeBrands.unshift({
            _id: `current-${currentBrand}`,
            name: currentBrand,
          });
        }

        setBrands(activeBrands);
      } catch (err) {
        console.error("Brand Loading Error:", err);

        setError(
          err.response?.data?.message ||
            "Unable to load brands.",
        );
      } finally {
        setBrandsLoading(false);
      }
    };

    fetchBrands();
  }, [product, productLoading]);

  // Populate product data
  useEffect(() => {
    if (productLoading) return;

    if (!product) {
      queueMicrotask(() => setInitializing(false));
      return;
    }

    queueMicrotask(() => {
    setFormData({
      name: product.name || "",
      brand: product.brand || "",
      category: product.category?._id || product.category || "",
      shortDescription: product.shortDescription || "",
      description: product.description || "",
      isActive: product.isActive ?? true,
      isFeatured: product.isFeatured ?? false,
      isNewArrival: product.isNewArrival ?? false,
      paymentMethods: {
        cod: product.paymentMethods?.cod !== false,
        online: product.paymentMethods?.online !== false,
      },
      seoTitle: product.seoTitle || "",
      seoDescription: product.seoDescription || "",
      seoKeywords: (product.seoKeywords || []).join(", "),
      hsnCode: product.hsnCode || "",
      gstRate: product.gstRate ?? "",
      isTaxable: product.isTaxable ?? true,
      weight: product.weight ?? "",
      length: product.length ?? "",
      width: product.width ?? "",
      height: product.height ?? "",
      warranty: product.warranty || "",
      boxContents: Array.isArray(product.boxContents) ? product.boxContents : [],
      manufacturer: product.manufacturer || "",
      countryOfOrigin: product.countryOfOrigin || "",
      returnPolicy: product.returnPolicy || "",
      shippingInfo: product.shippingInfo || "",
      returnEligible: product.returnEligible ?? true,
      isFreeShipping: product.isFreeShipping ?? false,
      status: product.status || (product.isActive ? "active" : "draft"),
    });

    setThumbnail(product.thumbnail || null);
    setGalleryImages(product.images || []);

    setHighlights(hydrateHighlights(product));
    setSpecificationGroups(hydrateSpecificationGroups(product));

    const populatedVariants = (product.variants || []).map(
      (variant) => {
        const attributeEntries = Object.entries(
          variant.attributes || {},
        ).map(([key, value]) => ({
          key,
          value: String(value ?? ""),
        }));

        return {
          sku: variant.sku || "",
          mrp: String(variant.mrp ?? ""),
          sellingPrice: String(variant.sellingPrice ?? ""),
          stock: Number(variant.stock ?? 0),
          lowStockThreshold: Number(
            variant.lowStockThreshold ?? 5,
          ),
          attributes: attributeEntries.length
            ? attributeEntries
            : [{ key: "", value: "" }],
          images: variant.images || [],
          isActive: variant.isActive ?? true,
          isDefault: variant.isDefault ?? false,
        };
      },
    );

    setVariants(
      populatedVariants.length
        ? populatedVariants
        : [initialVariant],
    );

    setInitializing(false);
    });
  }, [product, productLoading]);

  // Basic information
  const handleBasicChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Thumbnail
  const handleThumbnailChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      setThumbnail(null);
      return;
    }

    setThumbnail(file);
  };

  // Gallery
  const handleGalleryChange = (event) => {
    const files = Array.from(event.target.files || []);

    setGalleryImages((previous) => {
      const remainingSlots = 6 - previous.length;

      return [...previous, ...files.slice(0, remainingSlots)];
    });

    event.target.value = "";
  };

  const handleRemoveGalleryImage = (index) => {
    setGalleryImages((previous) =>
      previous.filter((_, imageIndex) => imageIndex !== index),
    );
  };

  // Highlights
  const handleAddHighlight = () => {
    setHighlights((previous) => [...previous, createEmptyHighlight()]);
  };

  const handleQuickAddHighlight = (preset) => {
    setHighlights((previous) => [
      ...previous,
      { text: preset.text, icon: preset.icon || "CheckCircle2" },
    ]);
  };

  const handleHighlightChange = (index, field, value) => {
    setHighlights((previous) =>
      previous.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    );
  };

  const handleRemoveHighlight = (index) => {
    setHighlights((previous) => previous.filter((_, i) => i !== index));
  };

  const handleMoveHighlight = (fromIndex, toIndex) => {
    setHighlights((previous) => moveArrayItem(previous, fromIndex, toIndex));
  };

  // Specification Groups
  const handleAddSpecificationGroup = () => {
    setSpecificationGroups((previous) => [
      ...previous,
      createEmptySpecificationGroup(""),
    ]);
  };

  const handleQuickAddSpecificationGroup = (preset) => {
    setSpecificationGroups((previous) => [
      ...previous,
      {
        groupName: preset.groupName,
        items: preset.items.map((item) => ({ ...item })),
      },
    ]);
  };

  const handleRemoveSpecificationGroup = (groupIndex) => {
    setSpecificationGroups((previous) =>
      previous.filter((_, i) => i !== groupIndex),
    );
  };

  const handleMoveSpecificationGroup = (fromIndex, toIndex) => {
    setSpecificationGroups((previous) =>
      moveArrayItem(previous, fromIndex, toIndex),
    );
  };

  const handleSpecificationGroupNameChange = (groupIndex, groupName) => {
    setSpecificationGroups((previous) =>
      previous.map((group, i) =>
        i === groupIndex ? { ...group, groupName } : group,
      ),
    );
  };

  const handleAddSpecificationAttribute = (groupIndex) => {
    setSpecificationGroups((previous) =>
      previous.map((group, i) =>
        i === groupIndex
          ? {
              ...group,
              items: [...(group.items || []), { name: "", value: "" }],
            }
          : group,
      ),
    );
  };

  const handleSpecificationAttributeChange = (
    groupIndex,
    itemIndex,
    field,
    value,
  ) => {
    setSpecificationGroups((previous) =>
      previous.map((group, i) =>
        i === groupIndex
          ? {
              ...group,
              items: (group.items || []).map((item, j) =>
                j === itemIndex ? { ...item, [field]: value } : item,
              ),
            }
          : group,
      ),
    );
  };

  const handleRemoveSpecificationAttribute = (groupIndex, itemIndex) => {
    setSpecificationGroups((previous) =>
      previous.map((group, i) =>
        i === groupIndex
          ? {
              ...group,
              items: (group.items || []).filter((_, j) => j !== itemIndex),
            }
          : group,
      ),
    );
  };

  const handleMoveSpecificationAttribute = (
    groupIndex,
    fromIndex,
    toIndex,
  ) => {
    setSpecificationGroups((previous) =>
      previous.map((group, i) =>
        i === groupIndex
          ? {
              ...group,
              items: moveArrayItem(group.items || [], fromIndex, toIndex),
            }
          : group,
      ),
    );
  };

  // Variants
  const handleAddVariant = () => {
    setVariants((previous) => [
      ...previous,
      {
        ...initialVariant,
        attributes: [{ key: "", value: "" }],
        images: [],
        isDefault: false,
      },
    ]);
  };

  const handleRemoveVariant = (index) => {
    setVariants((previous) =>
      previous.filter(
        (_, variantIndex) => variantIndex !== index,
      ),
    );
  };

  const handleVariantChange = (index, field, value) => {
    setVariants((previous) =>
      previous.map((variant, variantIndex) =>
        variantIndex === index
          ? { ...variant, [field]: value }
          : variant,
      ),
    );
  };

  const handleAddAttribute = (variantIndex) => {
    setVariants((previous) =>
      previous.map((variant, index) =>
        index === variantIndex
          ? {
              ...variant,
              attributes: [
                ...variant.attributes,
                { key: "", value: "" },
              ],
            }
          : variant,
      ),
    );
  };

  const handleAttributeChange = (
    variantIndex,
    attributeIndex,
    field,
    value,
  ) => {
    setVariants((previous) =>
      previous.map((variant, index) =>
        index === variantIndex
          ? {
              ...variant,
              attributes: variant.attributes.map(
                (attribute, attrIndex) =>
                  attrIndex === attributeIndex
                    ? { ...attribute, [field]: value }
                    : attribute,
              ),
            }
          : variant,
      ),
    );
  };

  const handleRemoveAttribute = (
    variantIndex,
    attributeIndex,
  ) => {
    setVariants((previous) =>
      previous.map((variant, index) =>
        index === variantIndex
          ? {
              ...variant,
              attributes: variant.attributes.filter(
                (_, attrIndex) =>
                  attrIndex !== attributeIndex,
              ),
            }
          : variant,
      ),
    );
  };

  const handleSetDefault = (selectedIndex) => {
    setVariants((previous) =>
      previous.map((variant, index) => ({
        ...variant,
        isDefault: index === selectedIndex,
      })),
    );
  };

  // Variant images
  const handleVariantImageChange = (variantIndex, event) => {
    const files = Array.from(event.target.files || []);

    setVariants((previous) =>
      previous.map((variant, index) => {
        if (index !== variantIndex) return variant;

        const remainingSlots = 6 - variant.images.length;

        return {
          ...variant,
          images: [
            ...variant.images,
            ...files.slice(0, remainingSlots),
          ],
        };
      }),
    );

    event.target.value = "";
  };

  const handleRemoveVariantImage = (
    variantIndex,
    imageIndex,
  ) => {
    setVariants((previous) =>
      previous.map((variant, index) =>
        index === variantIndex
          ? {
              ...variant,
              images: variant.images.filter(
                (_, imgIndex) => imgIndex !== imageIndex,
              ),
            }
          : variant,
      ),
    );
  };

  // Upload only new File objects; preserve existing Cloudinary images
  const uploadNewImages = async (images) => {
    const uploadedImages = [];
    const newFiles = [];

    images.forEach((image, index) => {
      if (
        typeof File !== "undefined" &&
        image instanceof File
      ) {
        newFiles.push({ image, index });
      } else {
        uploadedImages.push({ image, index });
      }
    });

    if (newFiles.length) {
      const response = await adminProductService.uploadImages(
        newFiles.map((item) => item.image),
      );

      const results = response.data || response.results || [];

      results.forEach((image, index) => {
        uploadedImages.push({
          image,
          index: newFiles[index].index,
        });
      });
    }

    return uploadedImages
      .sort((a, b) => a.index - b.index)
      .map((item) => item.image);
  };

  // Form submission
  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");

    if (!formData.name.trim() || !formData.brand.trim()) {
      setError("Product name and brand are required.");
      return;
    }

    if (!formData.category || !formData.description.trim()) {
      setError("Category and description are required.");
      return;
    }

    if (!thumbnail) {
      setError("Product thumbnail is required.");
      return;
    }

    if (!formData.paymentMethods?.cod && !formData.paymentMethods?.online) {
      setError("Enable at least one payment method.");
      return;
    }

    const activeVariants = variants.filter(
      (variant) => variant.isActive,
    );

    if (!activeVariants.length) {
      setError("At least one active variant is required.");
      return;
    }

    const defaultVariants = activeVariants.filter(
      (variant) => variant.isDefault,
    );

    if (defaultVariants.length !== 1) {
      setError(
        "Exactly one active default variant is required.",
      );
      return;
    }

    const skuValues = variants.map((variant) =>
      variant.sku.trim().toUpperCase(),
    );

    if (
      skuValues.some((sku) => !sku) ||
      new Set(skuValues).size !== skuValues.length
    ) {
      setError(
        "All variant SKUs are required and must be unique.",
      );
      return;
    }

    for (const variant of variants) {
      const mrp = Number(variant.mrp);
      const sellingPrice = Number(variant.sellingPrice);

      if (
        variant.mrp === "" ||
        variant.sellingPrice === "" ||
        !Number.isFinite(mrp) ||
        !Number.isFinite(sellingPrice) ||
        mrp < 0 ||
        sellingPrice < 0 ||
        sellingPrice > mrp
      ) {
        setError("Please enter valid variant prices.");
        return;
      }

      if (
        !Number.isInteger(Number(variant.stock)) ||
        Number(variant.stock) < 0 ||
        !Number.isInteger(
          Number(variant.lowStockThreshold),
        ) ||
        Number(variant.lowStockThreshold) < 0
      ) {
        setError(
          "Stock and low stock threshold must be valid integers.",
        );
        return;
      }

      const attributes = variant.attributes.filter(
        (attribute) =>
          attribute.key.trim() && attribute.value.trim(),
      );

      if (attributes.length !== variant.attributes.length) {
        setError(
          "Please complete or remove empty variant attributes.",
        );
        return;
      }

      if (variant.images.length > 6) {
        setError(
          "Each variant can have a maximum of 6 images.",
        );
        return;
      }
    }

    if (galleryImages.length > 6) {
      setError("Maximum 6 gallery images are allowed.");
      return;
    }

    try {
      setSubmitting(true);

      // Thumbnail
      let uploadedThumbnail = thumbnail;

      if (
        typeof File !== "undefined" &&
        thumbnail instanceof File
      ) {
        const response = await adminProductService.uploadImages([
          thumbnail,
        ]);

        uploadedThumbnail = (
          response.data ||
          response.results ||
          []
        )[0];
      }

      if (!uploadedThumbnail) {
        throw new Error("Thumbnail upload failed.");
      }

      // Gallery
      const uploadedGallery =
        await uploadNewImages(galleryImages);

      // Highlights & Structured Specifications
      const serializedHighlights = serializeHighlights(highlights);
      const serializedGroups = serializeSpecificationGroups(specificationGroups);
      const specificationsObject = flattenSpecificationGroups(serializedGroups);

      // Variants and their images
      const preparedVariants = await Promise.all(
        variants.map(async (variant) => {
          const uploadedVariantImages =
            await uploadNewImages(variant.images);

          const attributesObject = {};

          variant.attributes.forEach(({ key, value }) => {
            if (key.trim() && value.trim()) {
              attributesObject[key.trim()] = value.trim();
            }
          });

          return {
            sku: variant.sku.trim().toUpperCase(),
            mrp: Number(variant.mrp),
            sellingPrice: Number(variant.sellingPrice),
            stock: Number(variant.stock),
            lowStockThreshold: Number(
              variant.lowStockThreshold,
            ),
            attributes: attributesObject,
            images: uploadedVariantImages,
            isActive: variant.isActive,
            isDefault: variant.isDefault,
          };
        }),
      );

      const productData = {
        ...formData,
        paymentMethods: {
          cod: Boolean(formData.paymentMethods?.cod),
          online: Boolean(formData.paymentMethods?.online),
        },
        name: formData.name.trim(),
        brand: formData.brand.trim(),
        shortDescription: (formData.shortDescription || "").trim(),
        description: formData.description.trim(),
        thumbnail: uploadedThumbnail,
        images: uploadedGallery,
        highlights: serializedHighlights,
        specificationGroups: serializedGroups,
        specifications: specificationsObject,
        variants: preparedVariants,
        seoTitle: formData.seoTitle,
        seoDescription: formData.seoDescription,
        seoKeywords: formData.seoKeywords.split(",").map((item) => item.trim()).filter(Boolean),
        hsnCode: formData.hsnCode,
        ...(formData.gstRate !== "" && { gstRate: Number(formData.gstRate) }),
        isTaxable: Boolean(formData.isTaxable),
        ...(formData.weight !== "" && { weight: Number(formData.weight) }),
        ...(formData.length !== "" && { length: Number(formData.length) }),
        ...(formData.width !== "" && { width: Number(formData.width) }),
        ...(formData.height !== "" && { height: Number(formData.height) }),
        warranty: formData.warranty,
        boxContents: Array.isArray(formData.boxContents) ? formData.boxContents : [],
        manufacturer: formData.manufacturer,
        countryOfOrigin: formData.countryOfOrigin,
        returnPolicy: formData.returnPolicy,
        shippingInfo: formData.shippingInfo,
        returnEligible: Boolean(formData.returnEligible),
        isFreeShipping: Boolean(formData.isFreeShipping),
        status: formData.isActive ? "active" : "draft",
      };

      await dispatch(updateProductThunk({ productId, data: productData })).unwrap();
      message.success("Product updated successfully.");

      router.push("/admin/products");
      router.refresh();
    } catch (err) {
      console.error("Update Product Error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to update product. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (
    productLoading ||
    initializing ||
    categoriesLoading ||
    brandsLoading
  ) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          title="Edit Product"
          subtitle="Update product information, images, specifications and variants."
          backHref="/admin/products"
          backLabel="Back to Products"
        />
        <Card className="!border-[#E2E8F0]">
          <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3">
            <Spin size="large" />
            <p className="text-sm text-[#64748B]">
              Loading product information...
            </p>
          </div>
        </Card>
      </div>
    );
  }

  if (productError || !product) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          title="Edit Product"
          subtitle="Update product information, images, specifications and variants."
          backHref="/admin/products"
          backLabel="Back to Products"
        />
        <Alert
          type="error"
          showIcon
          title="Unable to load product"
          description={productError || "Product not found."}
          action={
            <Button size="small" onClick={() => router.push("/admin/products")}>
              Back to Products
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-7">
      <AdminPageHeader
        title="Edit Product"
        subtitle="Update product information, images, specifications and variants."
        backHref="/admin/products"
        backLabel="Back to Products"
      />

      {error && <Alert type="error" showIcon title={error} />}

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <ProductBasicInformation
          formData={formData}
          categories={categories}
          brands={brands}
          brandsLoading={brandsLoading}
          onChange={handleBasicChange}
        />

        <ProductImagesSection
          thumbnail={thumbnail}
          galleryImages={galleryImages}
          onThumbnailChange={handleThumbnailChange}
          onGalleryChange={handleGalleryChange}
          onRemoveGalleryImage={handleRemoveGalleryImage}
        />

        <ProductHighlightsSection
          highlights={highlights}
          onAdd={handleAddHighlight}
          onQuickAdd={handleQuickAddHighlight}
          onChange={handleHighlightChange}
          onRemove={handleRemoveHighlight}
          onMove={handleMoveHighlight}
        />

        <ProductSpecifications
          specificationGroups={specificationGroups}
          onAddGroup={handleAddSpecificationGroup}
          onQuickAddGroup={handleQuickAddSpecificationGroup}
          onRemoveGroup={handleRemoveSpecificationGroup}
          onMoveGroup={handleMoveSpecificationGroup}
          onGroupNameChange={handleSpecificationGroupNameChange}
          onAddAttribute={handleAddSpecificationAttribute}
          onAttributeChange={handleSpecificationAttributeChange}
          onRemoveAttribute={handleRemoveSpecificationAttribute}
          onMoveAttribute={handleMoveSpecificationAttribute}
        />

        <ProductVariantsSection
          variants={variants}
          onAddVariant={handleAddVariant}
          onRemoveVariant={handleRemoveVariant}
          onVariantChange={handleVariantChange}
          onAddAttribute={handleAddAttribute}
          onAttributeChange={handleAttributeChange}
          onRemoveAttribute={handleRemoveAttribute}
          onSetDefault={handleSetDefault}
          onVariantImageChange={handleVariantImageChange}
          onRemoveVariantImage={handleRemoveVariantImage}
        />

        <ProductStatusSection
          formData={formData}
          onChange={handleBasicChange}
        />
        <ProductPaymentMethodsSection
          value={formData.paymentMethods}
          onChange={(paymentMethods) =>
            setFormData((previous) => ({ ...previous, paymentMethods }))
          }
          disabled={submitting}
        />

        <ProductFormActions
          loading={submitting}
          onCancel={() => router.push("/admin/products")}
          submitLabel="Save Changes"
          loadingLabel="Updating Product..."
        />
      </form>
    </div>
  );
}
