import assert from "node:assert/strict";
import test from "node:test";

import {
  getCommonPaymentAvailability,
  getProductPaymentAvailability,
} from "../src/lib/paymentAvailability.mjs";

const product = (cod, online) => ({ paymentMethods: { cod, online } });
const item = (paymentMethods) => ({ product: paymentMethods });

test("products support both methods or either independently", () => {
  assert.deepEqual(getProductPaymentAvailability(product(true, true)), {
    cod: true,
    online: true,
  });
  assert.deepEqual(getProductPaymentAvailability(product(true, false)), {
    cod: true,
    online: false,
  });
  assert.deepEqual(getProductPaymentAvailability(product(false, true)), {
    cod: false,
    online: true,
  });
});

test("legacy products without payment settings retain both methods", () => {
  assert.deepEqual(getProductPaymentAvailability({}), {
    cod: true,
    online: true,
  });
});

test("checkout computes COD, Online, and incompatible mixed-cart intersections", () => {
  assert.deepEqual(
    getCommonPaymentAvailability([item(product(true, true)), item(product(true, false))]),
    { cod: true, online: false },
  );
  assert.deepEqual(
    getCommonPaymentAvailability([item(product(false, true)), item(product(true, true))]),
    { cod: false, online: true },
  );
  assert.deepEqual(
    getCommonPaymentAvailability([item(product(true, false)), item(product(false, true))]),
    { cod: false, online: false },
  );
});
