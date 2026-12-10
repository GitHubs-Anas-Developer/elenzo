import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";

import Address from "../src/models/address.model.js";
import Cart from "../src/models/cart.model.js";
import Order from "../src/models/order.model.js";
import Product from "../src/models/product.model.js";
import { createOrder } from "../src/services/order.service.js";
import { initiatePayment } from "../src/services/payment.service.js";
import {
  getCommonPaymentMethods,
  getProductPaymentMethods,
} from "../src/utils/payment-methods.js";

const codAndOnline = { paymentMethods: { cod: true, online: true } };
const codOnly = { paymentMethods: { cod: true, online: false } };
const onlineOnly = { paymentMethods: { cod: false, online: true } };

test("payment availability covers supported methods and legacy defaults", () => {
  assert.deepEqual(getProductPaymentMethods(codAndOnline), { cod: true, online: true });
  assert.deepEqual(getProductPaymentMethods(codOnly), { cod: true, online: false });
  assert.deepEqual(getProductPaymentMethods(onlineOnly), { cod: false, online: true });
  assert.deepEqual(getProductPaymentMethods({}), { cod: true, online: true });
  assert.deepEqual(getProductPaymentMethods({ paymentMethods: { cod: false, online: false } }), {
    cod: false,
    online: false,
  });
});

test("mixed carts expose only methods supported by every product", () => {
  assert.deepEqual(getCommonPaymentMethods([codAndOnline, codOnly]), {
    cod: true,
    online: false,
  });
  assert.deepEqual(getCommonPaymentMethods([codAndOnline, onlineOnly]), {
    cod: false,
    online: true,
  });
  assert.deepEqual(getCommonPaymentMethods([codOnly, onlineOnly]), {
    cod: false,
    online: false,
  });
  assert.deepEqual(getCommonPaymentMethods([]), { cod: false, online: false });
});

test("order service rejects an unsupported method from the customer API payload", async () => {
  const originals = {
    startSession: mongoose.startSession,
    orderFindOne: Order.findOne,
    orderCreate: Order.create,
    addressFindOne: Address.findOne,
    cartFindOne: Cart.findOne,
  };
  const userId = new mongoose.Types.ObjectId();
  const addressId = new mongoose.Types.ObjectId();
  const variantId = new mongoose.Types.ObjectId();
  let transactionActive = false;
  let orderCreated = false;
  const product = {
    _id: new mongoose.Types.ObjectId(),
    name: "Online-disabled product",
    slug: "online-disabled-product",
    isActive: true,
    status: "active",
    paymentMethods: { cod: true, online: false },
    thumbnail: { url: "https://example.com/image.webp", publicId: "product/image" },
    variants: {
      id: (id) =>
        String(id) === String(variantId)
          ? {
              _id: variantId,
              sku: "TEST-1",
              isActive: true,
              stock: 3,
              mrp: 20,
              sellingPrice: 15,
              attributes: {},
            }
          : null,
    },
  };

  mongoose.startSession = async () => ({
    startTransaction() { transactionActive = true; },
    inTransaction() { return transactionActive; },
    async abortTransaction() { transactionActive = false; },
    async endSession() {},
  });
  Order.findOne = async () => null;
  Order.create = async () => { orderCreated = true; };
  Address.findOne = () => ({
    session: () => ({
      lean: async () => ({ _id: addressId, fullName: "Test Buyer" }),
    }),
  });
  Cart.findOne = () => ({
    session: () => ({
      populate: async () => ({
        items: [{ product, variantId, quantity: 1 }],
      }),
    }),
  });

  try {
    await assert.rejects(
      createOrder(userId, {
        addressId,
        paymentMethod: "Online",
        checkoutRequestId: "36a8d9d0-1780-4a9e-9531-61f40e9daf25",
      }),
      (error) =>
        error.statusCode === 400 &&
        /Online payment is unavailable/.test(error.message),
    );
    assert.equal(orderCreated, false);
  } finally {
    mongoose.startSession = originals.startSession;
    Order.findOne = originals.orderFindOne;
    Order.create = originals.orderCreate;
    Address.findOne = originals.addressFindOne;
    Cart.findOne = originals.cartFindOne;
  }
});

test("Razorpay initiation rejects products whose online method was disabled", async () => {
  const originals = { orderFindOne: Order.findOne, productFind: Product.find };
  const productId = new mongoose.Types.ObjectId();
  const order = {
    _id: new mongoose.Types.ObjectId(),
    paymentMethod: "Online",
    paymentStatus: "Pending",
    orderStatus: "Pending",
    totalAmount: 15,
    items: [{ product: productId }],
  };

  Order.findOne = async () => order;
  Product.find = () => ({
    select: async () => [
      {
        _id: productId,
        name: "Recently disabled online payment",
        isActive: true,
        status: "active",
        paymentMethods: { cod: true, online: false },
      },
    ],
  });

  try {
    await assert.rejects(
      initiatePayment(order._id, new mongoose.Types.ObjectId()),
      (error) =>
        error.statusCode === 409 &&
        /Online payment is no longer available/.test(error.message),
    );
  } finally {
    Order.findOne = originals.orderFindOne;
    Product.find = originals.productFind;
  }
});
