import mongoose from "mongoose";

import Cart from "../models/cart.model.js";
import Product from "../models/product.model.js";
import ShoppingSync from "../models/shopping-sync.model.js";
import Wishlist from "../models/wishlist.model.js";
import { getProductPaymentMethods } from "../utils/payment-methods.js";

const MAX_QUANTITY = 100;

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const productSelection =
  "name slug brand thumbnail basePrice totalStock isActive status variants paymentMethods";

const idString = (value) => String(value?._id || value || "");

const cartItemKey = (productId, variantId) =>
  `${idString(productId)}:${idString(variantId)}`;

const mapAttributes = (attributes) => {
  if (attributes instanceof Map) return Object.fromEntries(attributes.entries());
  if (attributes && typeof attributes.toObject === "function") {
    return attributes.toObject();
  }
  return attributes || {};
};

const toPublicProduct = (
  product,
  requestedVariantId = "",
  requestedProductId = "",
) => {
  if (!product) {
    const variant = requestedVariantId
      ? [{
          _id: requestedVariantId,
          sku: "",
          attributes: {},
          mrp: 0,
          sellingPrice: 0,
          stock: 0,
          isActive: false,
          isDefault: false,
          images: [],
        }]
      : [];

    return {
      _id: requestedProductId,
      name: "Unavailable product",
      slug: "",
      brand: "",
      thumbnail: null,
      basePrice: 0,
      totalStock: 0,
      isActive: false,
      paymentMethods: { cod: false, online: false },
      variants: variant,
    };
  }

  const variants = (product.variants || []).map((variant) => ({
    _id: idString(variant),
    sku: variant.sku || "",
    attributes: mapAttributes(variant.attributes),
    mrp: Number(variant.mrp || 0),
    sellingPrice: Number(variant.sellingPrice || 0),
    stock: Number(variant.stock || 0),
    isActive: variant.isActive !== false,
    isDefault: Boolean(variant.isDefault),
    images: Array.isArray(variant.images) ? variant.images : [],
  }));

  if (
    requestedVariantId &&
    !variants.some((variant) => variant._id === requestedVariantId)
  ) {
    variants.push({
      _id: requestedVariantId,
      sku: "",
      attributes: {},
      mrp: 0,
      sellingPrice: 0,
      stock: 0,
      isActive: false,
      isDefault: false,
      images: [],
    });
  }

  return {
    _id: idString(product),
    name: product.name || "Unavailable product",
    slug: product.slug || "",
    brand: product.brand || "",
    thumbnail: product.thumbnail || null,
    basePrice: Number(product.basePrice || 0),
    totalStock: Number(product.totalStock || 0),
    isActive: product.isActive !== false,
    paymentMethods: getProductPaymentMethods(product),
    variants,
  };
};

const normalizeCartItems = (cart = []) => {
  const normalized = new Map();

  for (const item of cart) {
    const productId = String(item?.productId || "").toLowerCase();
    const variantId = String(item?.variantId || "").toLowerCase();
    const quantity = Number(item?.quantity);
    if (
      !mongoose.isValidObjectId(productId) ||
      !mongoose.isValidObjectId(variantId) ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      continue;
    }

    const key = cartItemKey(productId, variantId);
    const previous = normalized.get(key);
    normalized.set(key, {
      productId,
      variantId,
      quantity: Math.min(
        MAX_QUANTITY,
        (previous?.quantity || 0) + quantity,
      ),
    });
  }

  return [...normalized.values()];
};

const normalizeWishlist = (wishlist = []) =>
  [...new Set(
    wishlist
      .map((value) => String(value || "").toLowerCase())
      .filter((value) => mongoose.isValidObjectId(value)),
  )];

const getProducts = async (productIds, session = null) => {
  if (!productIds.length) return [];

  let query = Product.find({ _id: { $in: productIds } }).select(productSelection);
  if (session) query = query.session(session);
  return query.lean();
};

export const validateGuestShopping = async ({ cart = [], wishlist = [] } = {}) => {
  const guestCart = normalizeCartItems(cart);
  const guestWishlist = normalizeWishlist(wishlist);
  const productIds = [...new Set([
    ...guestCart.map((item) => item.productId),
    ...guestWishlist,
  ])];
  const products = await getProducts(productIds);
  const productsById = new Map(
    products.map((product) => [idString(product).toLowerCase(), product]),
  );

  return {
    cart: guestCart.map((item) => {
      const product = productsById.get(item.productId);
      const variant = product?.variants?.find(
        (candidate) => idString(candidate).toLowerCase() === item.variantId,
      );
      const stock = Math.max(0, Number(variant?.stock || 0));
      const isAvailable = Boolean(
        product?.isActive && variant?.isActive !== false && stock > 0,
      );

      return {
        _id: `guest:${item.productId}:${item.variantId}`,
        product: toPublicProduct(product, item.variantId, item.productId),
        variantId: item.variantId,
        quantity: item.quantity,
        isAvailable,
        availableStock: stock,
      };
    }),
    wishlist: guestWishlist.map((productId) =>
      toPublicProduct(productsById.get(productId), "", productId),
    ),
  };
};

export const mergeGuestShopping = async (
  userId,
  { syncId, cart = [], wishlist = [] } = {},
) => {
  const guestCart = normalizeCartItems(cart);
  const guestWishlist = normalizeWishlist(wishlist);

  if (guestCart.length === 0 && guestWishlist.length === 0) {
    return { alreadySynced: false, noOp: true };
  }

  const priorSync = await ShoppingSync.findOne({ user: userId, syncId }).lean();
  if (priorSync) return { alreadySynced: true };

  const session = await mongoose.startSession();
  const result = {
    alreadySynced: false,
    mergedCartLines: 0,
    mergedWishlistItems: 0,
    skippedCartLines: 0,
    skippedWishlistItems: 0,
  };

  try {
    await session.withTransaction(async () => {
      result.alreadySynced = false;
      result.mergedCartLines = 0;
      result.mergedWishlistItems = 0;
      result.skippedCartLines = 0;
      result.skippedWishlistItems = 0;

      const existingSync = await ShoppingSync.findOne({ user: userId, syncId })
        .session(session)
        .lean();
      if (existingSync) {
        result.alreadySynced = true;
        return;
      }

      await ShoppingSync.create([{ user: userId, syncId }], { session });

      const productIds = [...new Set([
        ...guestCart.map((item) => item.productId),
        ...guestWishlist,
      ])];
      const products = await getProducts(productIds, session);
      const productsById = new Map(
        products.map((product) => [idString(product).toLowerCase(), product]),
      );

      let accountCart = await Cart.findOne({ user: userId }).session(session);
      if (!accountCart) {
        [accountCart] = await Cart.create(
          [{ user: userId, items: [] }],
          { session },
        );
      }

      for (const guestItem of guestCart) {
        const product = productsById.get(guestItem.productId);
        const variant = product?.variants?.find(
          (candidate) => idString(candidate).toLowerCase() === guestItem.variantId,
        );
        const stock = Math.max(0, Number(variant?.stock || 0));

        if (!product?.isActive || !variant || variant.isActive === false || stock < 1) {
          result.skippedCartLines += 1;
          continue;
        }

        const existingItem = accountCart.items.find(
          (item) =>
            cartItemKey(item.product, item.variantId).toLowerCase() ===
            cartItemKey(guestItem.productId, guestItem.variantId).toLowerCase(),
        );

        if (existingItem) {
          const existingQuantity = Number(existingItem.quantity) || 0;
          if (existingQuantity < 1 || existingQuantity > stock) {
            result.skippedCartLines += 1;
            continue;
          }
          existingItem.quantity = Math.min(
            MAX_QUANTITY,
            stock,
            existingQuantity + guestItem.quantity,
          );
        } else {
          accountCart.items.push({
            product: guestItem.productId,
            variantId: guestItem.variantId,
            quantity: Math.min(MAX_QUANTITY, stock, guestItem.quantity),
          });
        }

        result.mergedCartLines += 1;
      }

      if (result.mergedCartLines > 0) await accountCart.save({ session });

      let accountWishlist = await Wishlist.findOne({ user: userId }).session(
        session,
      );
      if (!accountWishlist) {
        [accountWishlist] = await Wishlist.create(
          [{ user: userId, products: [] }],
          { session },
        );
      }

      const existingWishlistIds = new Set(
        accountWishlist.products.map((productId) => idString(productId)),
      );
      const seenWishlistIds = new Set(existingWishlistIds);
      for (const productId of guestWishlist) {
        const product = productsById.get(productId);
        if (!product) {
          result.skippedWishlistItems += 1;
          continue;
        }
        if (seenWishlistIds.has(productId)) continue;
        seenWishlistIds.add(productId);
        accountWishlist.products.push(productId);
        result.mergedWishlistItems += 1;
      }

      if (result.mergedWishlistItems > 0) {
        await accountWishlist.save({ session });
      }

      if (result.skippedCartLines > 0 || result.skippedWishlistItems > 0) {
        throw createError(
          "Some saved products are unavailable or exceed current stock. Update your saved items and retry sync.",
          409,
        );
      }
    });
  } catch (error) {
    if (error?.code === 11000) {
      const committedSync = await ShoppingSync.findOne({ user: userId, syncId })
        .lean();
      if (committedSync) return { alreadySynced: true };
    }
    throw error;
  } finally {
    await session.endSession();
  }

  return result;
};
