import mongoose from "mongoose";
import Product from "../models/product.model.js";
import Category from "../models/category.model.js";
import {
  generateProductSeoMetadata,
  getProductSeoUpdates,
} from "../utils/product-seo.js";

// Custom service error
const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Validate category
const validateCategory = async (categoryId) => {
  if (!mongoose.isValidObjectId(categoryId)) {
    throw createError("Invalid category ID");
  }

  const category = await Category.findById(categoryId);

  if (!category) {
    throw createError("Category not found", 404);
  }

  if (!category.isActive) {
    throw createError("Cannot assign product to an inactive category");
  }
};

// Validate variant SKUs
const validateVariantSkus = async (variants, currentProductId = null) => {
  if (!variants?.length) return;

  const skus = variants.map((variant) => variant.sku.trim().toUpperCase());

  // Check duplicate SKUs within the same product
  if (new Set(skus).size !== skus.length) {
    throw createError("Duplicate variant SKU found");
  }

  if (variants.filter((variant) => variant.isActive !== false && variant.isDefault).length > 1) {
    throw createError("Only one active default variant is allowed");
  }
  for (const variant of variants) {
    if (Number(variant.sellingPrice) > Number(variant.mrp)) {
      throw createError("Selling price cannot exceed MRP");
    }
    if (!Number.isSafeInteger(Number(variant.stock)) || Number(variant.stock) < 0) {
      throw createError("Stock must be a non-negative whole number");
    }
  }

  // Check SKU conflicts with other products
  const query = {
    variants: { $elemMatch: { sku: { $in: skus.map((sku) => new RegExp(`^${sku.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i")) } } },
  };

  if (currentProductId) {
    query._id = { $ne: currentProductId };
  }

  const existingProduct = await Product.findOne(query);

  if (existingProduct) {
    throw createError("One or more variant SKUs already exist", 409);
  }
};

const mapProductWriteError = (error) => {
  if (error?.code === 11000) {
    const key = Object.keys(error.keyPattern || {})[0];
    if (key === "variants.sku") throw createError("One or more variant SKUs already exist", 409);
    if (key === "slug") throw createError("Product name already exists", 409);
  }
  throw error;
};

// Generate product slug
const generateSlug = (name) => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
};

const normalizeStructuredProductFields = (data) => {
  if (Array.isArray(data.highlights)) {
    data.highlights = data.highlights
      .map((item) => ({
        text: String(item?.text || "").trim(),
        icon: String(item?.icon || "CheckCircle2").trim() || "CheckCircle2",
      }))
      .filter((item) => item.text.length > 0);
  }

  if (Array.isArray(data.specificationGroups)) {
    data.specificationGroups = data.specificationGroups
      .map((group) => ({
        groupName: String(group?.groupName || "").trim(),
        items: Array.isArray(group?.items)
          ? group.items
              .map((item) => ({
                name: String(item?.name || "").trim(),
                value: String(item?.value || "").trim(),
              }))
              .filter((item) => item.name.length > 0 && item.value.length > 0)
          : [],
      }))
      .filter((group) => group.groupName.length > 0 && group.items.length > 0);

    // Keep flat specifications map synchronized for backward compatibility
    if (
      data.specifications === undefined ||
      (data.specifications &&
        typeof data.specifications === "object" &&
        Object.keys(data.specifications).length === 0)
    ) {
      const flattened = {};
      for (const group of data.specificationGroups) {
        for (const item of group.items) {
          if (!flattened[item.name]) {
            flattened[item.name] = item.value;
          }
        }
      }
      data.specifications = flattened;
    }
  }

  if (Array.isArray(data.boxContents)) {
    data.boxContents = data.boxContents
      .map((item) => String(item || "").trim())
      .filter(Boolean);
  }
};

// 1. Create Product
export const createProduct = async (productData) => {
  const data = { ...productData };
  normalizeStructuredProductFields(data);
  const { category, name } = data;
  const variants = data.variants;
  data.status = data.status || (data.isActive === false ? "draft" : "active");
  data.isActive = data.status === "active";

  await validateCategory(category);
  await validateVariantSkus(variants);

  const slug = generateSlug(name);

  if (!slug) {
    throw createError("Invalid product name");
  }

  const activeVariants = variants.filter((variant) => variant.isActive !== false);
  if (!activeVariants.length) throw createError("At least one variant must be active");
  if (!variants.some((variant) => variant.isActive !== false && variant.isDefault)) {
    variants[0].isDefault = true;
  }

  const existingProduct = await Product.findOne({ slug });

  if (existingProduct) {
    throw createError("Product already exists", 409);
  }

  try {
    Object.assign(data, {
      ...generateProductSeoMetadata(data),
      ...(data.seoTitle?.trim() ? { seoTitle: data.seoTitle.trim() } : {}),
      ...(data.seoDescription?.trim()
        ? { seoDescription: data.seoDescription.trim() }
        : {}),
    });
    return await Product.create(data);
  } catch (error) {
    return mapProductWriteError(error);
  }
};

// 2. Get All Active Products (Public)
export const getAllProducts = async (filters = {}) => {
  const query = {
    isActive: true,
    status: { $in: ["active", null] },
  };

  if (typeof filters.isFeatured === "boolean") {
    query.isFeatured = filters.isFeatured;
  }

  if (typeof filters.isNewArrival === "boolean") {
    query.isNewArrival = filters.isNewArrival;
  }

  if (filters.category) {
    if (!mongoose.isValidObjectId(filters.category)) {
      throw createError("Invalid category ID");
    }

    const parentCategory = await Category.findById(filters.category).select(
      "_id",
    );

    if (!parentCategory) {
      throw createError("Category not found", 404);
    }

    // Find all direct child categories
    const childCategories = await Category.find({
      parentCategory: parentCategory._id,
      isActive: true,
    }).select("_id");

    const categoryIds = [
      parentCategory._id,
      ...childCategories.map((category) => category._id),
    ];

    query.category = { $in: categoryIds };
  }

  if (filters.brand?.trim()) {
    const brand = filters.brand.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    query.brand = {
      $regex: `^${brand}$`,
      $options: "i",
    };
  }
  if (filters.search?.trim()) {
    query.$text = { $search: filters.search.trim() };
  }

  if (filters.inStock === true || filters.inStock === "true") query.totalStock = { $gt: 0 };
  if (filters.inStock === false || filters.inStock === "false") query.totalStock = 0;

  if (filters.minRating !== undefined) {
    const minRating = Number(filters.minRating);
    if (!Number.isFinite(minRating) || minRating < 0 || minRating > 5) {
      throw createError("Minimum rating must be between 0 and 5");
    }
    query["ratings.average"] = { $gte: minRating };
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    query.basePrice = {};

    if (filters.minPrice !== undefined) {
      query.basePrice.$gte = Number(filters.minPrice);
    }

    if (filters.maxPrice !== undefined) {
      query.basePrice.$lte = Number(filters.maxPrice);
    }
  }

  const sortOptions = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },

    "price-low-high": { basePrice: 1 },
    "price-high-low": { basePrice: -1 },

    // Backward compatibility
    priceLowToHigh: { basePrice: 1 },
    priceHighToLow: { basePrice: -1 },

    nameAZ: { name: 1 },
    nameZA: { name: -1 },
  };

  const sort = sortOptions[filters.sort] || { createdAt: -1 };

  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(filters.limit) || 10));
  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    Product.find(query)
      .populate("category", "name slug")
      .sort(sort)
      .skip(skip)
      .limit(limit),

    Product.countDocuments(query),
  ]);

  return {
    products,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
  };
};

// 2.1 Get All Products (Admin - Includes Inactive Products)
export const getAdminProducts = async (filters = {}) => {
  const query = {};

  if (typeof filters.isActive === "boolean") {
    query.isActive = filters.isActive;
  }

  if (typeof filters.isFeatured === "boolean") {
    query.isFeatured = filters.isFeatured;
  }

  if (typeof filters.isNewArrival === "boolean") {
    query.isNewArrival = filters.isNewArrival;
  }

  if (filters.category) {
    if (!mongoose.isValidObjectId(filters.category)) {
      throw createError("Invalid category ID");
    }

    query.category = filters.category;
  }

  if (filters.brand?.trim()) {
    query.brand = filters.brand.trim();
  }

  if (filters.search?.trim()) {
    query.$text = { $search: filters.search.trim() };
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    query.basePrice = {};

    if (filters.minPrice !== undefined) {
      query.basePrice.$gte = Number(filters.minPrice);
    }

    if (filters.maxPrice !== undefined) {
      query.basePrice.$lte = Number(filters.maxPrice);
    }
  }

  const sortOptions = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    priceLowToHigh: { basePrice: 1 },
    priceHighToLow: { basePrice: -1 },
    nameAZ: { name: 1 },
    nameZA: { name: -1 },
  };

  const sort = sortOptions[filters.sort] || { createdAt: -1 };

  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(filters.limit) || 10));
  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    Product.find(query)
      .populate("category", "name slug")
      .sort(sort)
      .skip(skip)
      .limit(limit),

    Product.countDocuments(query),
  ]);

  return {
    products,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
  };
};

// 3. Get Single Active Product (Public)
export const getProductById = async (productId) => {
  if (!mongoose.isValidObjectId(productId)) {
    throw createError("Invalid product ID");
  }

  const product = await Product.findOne({
    _id: productId,
    isActive: true,
    status: { $in: ["active", null] },
  }).populate("category", "name slug");

  if (!product) {
    throw createError("Product not found", 404);
  }

  return product;
};

// Get Single Product (Admin - Includes Inactive Products)
export const getAdminProductById = async (productId) => {
  if (!mongoose.isValidObjectId(productId)) {
    throw createError("Invalid product ID");
  }

  const product = await Product.findById(productId).populate(
    "category",
    "name slug",
  );

  if (!product) {
    throw createError("Product not found", 404);
  }

  return product;
};

// 4. Get Single Active Product by Slug (Public)
export const getProductBySlug = async (slug) => {
  if (!slug || typeof slug !== "string") {
    throw createError("Invalid product slug");
  }

  const product = await Product.findOne({
    slug: slug.toLowerCase().trim(),
    isActive: true,
    status: { $in: ["active", null] },
  }).populate("category", "name slug");

  if (!product) {
    throw createError("Product not found", 404);
  }

  return product;
};

// 4. Update Product (Admin)
export const updateProduct = async (productId, updateData) => {
  if (!mongoose.isValidObjectId(productId)) {
    throw createError("Invalid product ID");
  }

  const normalizedUpdate = { ...updateData };
  normalizeStructuredProductFields(normalizedUpdate);
  updateData = normalizedUpdate;

  const product = await Product.findById(productId);

  if (!product) {
    throw createError("Product not found", 404);
  }

  if (updateData.category !== undefined) {
    await validateCategory(updateData.category);
  }

  if (updateData.variants !== undefined) {
    await validateVariantSkus(updateData.variants, productId);
    const activeVariants = updateData.variants.filter((variant) => variant.isActive !== false);
    if (!activeVariants.length) throw createError("At least one variant must be active");
    if (!activeVariants.some((variant) => variant.isDefault)) activeVariants[0].isDefault = true;
  }

  const productDataForSeo = {
    ...product.toObject(),
    ...updateData,
    variants: updateData.variants ?? product.variants,
  };
  Object.assign(
    updateData,
    getProductSeoUpdates(product, productDataForSeo, updateData),
  );

  if (updateData.name) {
    const slug = generateSlug(updateData.name);

    if (!slug) {
      throw createError("Invalid product name");
    }

    const existingProduct = await Product.findOne({
      slug,
      _id: { $ne: productId },
    });

    if (existingProduct) {
      throw createError("Product name already exists", 409);
    }
  }

  Object.assign(product, updateData);
  if (updateData.status !== undefined) {
    product.isActive = updateData.status === "active";
  } else if (updateData.isActive !== undefined) {
    product.status = updateData.isActive ? "active" : "draft";
  }

  try {
    await product.save();
  } catch (error) {
    mapProductWriteError(error);
  }

  return product;
};

// 5. Delete Product (Admin)
export const deleteProduct = async (productId) => {
  if (!mongoose.isValidObjectId(productId)) {
    throw createError("Invalid product ID");
  }

  const product = await Product.findById(productId);

  if (!product) {
    throw createError("Product not found", 404);
  }

  await Product.findByIdAndDelete(productId);

  return product;
};

// 6. Toggle Product Status (Admin)
export const toggleProductStatus = async (productId) => {
  if (!mongoose.isValidObjectId(productId)) {
    throw createError("Invalid product ID");
  }

  const product = await Product.findById(productId);

  if (!product) {
    throw createError("Product not found", 404);
  }

  product.isActive = !product.isActive;
  product.status = product.isActive ? "active" : "draft";
  Object.assign(product, getProductSeoUpdates(product, product, {}));

  await product.save();

  return product;
};

// 7. Get Related Products (Public)
export const getRelatedProducts = async (productId, limit = 10) => {
  if (!mongoose.isValidObjectId(productId)) {
    throw createError("Invalid product ID");
  }

  const currentProduct = await Product.findOne({
    _id: productId,
    isActive: true,
    status: { $in: ["active", null] },
  }).select("_id category brand basePrice");

  if (!currentProduct) {
    throw createError("Product not found", 404);
  }

  const safeLimit = Math.min(20, Math.max(1, Number(limit) || 10));

  const minPrice = currentProduct.basePrice * 0.7;
  const maxPrice = currentProduct.basePrice * 1.3;

  const products = await Product.find({
    _id: { $ne: currentProduct._id },
    category: currentProduct.category,
    isActive: true,
    status: { $in: ["active", null] },
    totalStock: { $gt: 0 },
    basePrice: { $gte: minPrice, $lte: maxPrice },
  })
    .populate("category", "name slug")
    .sort({
      brand: currentProduct.brand === "" ? 1 : -1,
      createdAt: -1,
    })
    .limit(safeLimit);

  products.sort((a, b) => {
    const aSameBrand = a.brand === currentProduct.brand ? 1 : 0;
    const bSameBrand = b.brand === currentProduct.brand ? 1 : 0;
    return bSameBrand - aSameBrand;
  });

  return products;
};
