import assert from "node:assert/strict";
import test from "node:test";

import { assertRazorpayMode, getRazorpayMode } from "../src/utils/razorpayGateway.js";

test("Razorpay defaults to TEST mode and rejects a mismatched live key", () => {
  const originalMode = process.env.RAZORPAY_MODE;
  const originalKeyId = process.env.RAZORPAY_KEY_ID;

  try {
    delete process.env.RAZORPAY_MODE;
    process.env.RAZORPAY_KEY_ID = "rzp_test_placeholder";
    assert.equal(getRazorpayMode(), "test");
    assert.equal(assertRazorpayMode(), "test");

    process.env.RAZORPAY_MODE = "test";
    process.env.RAZORPAY_KEY_ID = "rzp_live_placeholder";
    assert.throws(() => assertRazorpayMode(), /does not match/);
  } finally {
    if (originalMode === undefined) delete process.env.RAZORPAY_MODE;
    else process.env.RAZORPAY_MODE = originalMode;
    if (originalKeyId === undefined) delete process.env.RAZORPAY_KEY_ID;
    else process.env.RAZORPAY_KEY_ID = originalKeyId;
  }
});

test("Razorpay preserves LIVE mode when mode is unset and the configured key is live", () => {
  const originalMode = process.env.RAZORPAY_MODE;
  const originalKeyId = process.env.RAZORPAY_KEY_ID;

  try {
    delete process.env.RAZORPAY_MODE;
    process.env.RAZORPAY_KEY_ID = "rzp_live_placeholder";
    assert.equal(getRazorpayMode(), "live");
    assert.equal(assertRazorpayMode(), "live");
  } finally {
    if (originalMode === undefined) delete process.env.RAZORPAY_MODE;
    else process.env.RAZORPAY_MODE = originalMode;
    if (originalKeyId === undefined) delete process.env.RAZORPAY_KEY_ID;
    else process.env.RAZORPAY_KEY_ID = originalKeyId;
  }
});

test("Razorpay rejects unknown modes and unrecognized key prefixes", () => {
  const originalMode = process.env.RAZORPAY_MODE;
  const originalKeyId = process.env.RAZORPAY_KEY_ID;

  try {
    process.env.RAZORPAY_MODE = "sandbox-ish";
    process.env.RAZORPAY_KEY_ID = "rzp_test_placeholder";
    assert.throws(() => assertRazorpayMode(), /must be either test or live/);

    process.env.RAZORPAY_MODE = "test";
    process.env.RAZORPAY_KEY_ID = "placeholder";
    assert.throws(() => assertRazorpayMode(), /must use the rzp_test_ or rzp_live_ prefix/);
  } finally {
    if (originalMode === undefined) delete process.env.RAZORPAY_MODE;
    else process.env.RAZORPAY_MODE = originalMode;
    if (originalKeyId === undefined) delete process.env.RAZORPAY_KEY_ID;
    else process.env.RAZORPAY_KEY_ID = originalKeyId;
  }
});
