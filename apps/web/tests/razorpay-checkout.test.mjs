import assert from "node:assert/strict";
import test from "node:test";

import { createRazorpayScriptLoader } from "../src/lib/razorpayCheckout.mjs";

class FakeScript {
  listeners = new Map();
  removed = false;

  addEventListener(name, callback) {
    const handlers = this.listeners.get(name) || new Set();
    handlers.add(callback);
    this.listeners.set(name, handlers);
  }

  removeEventListener(name, callback) {
    this.listeners.get(name)?.delete(callback);
  }

  dispatch(name) {
    for (const callback of [...(this.listeners.get(name) || [])]) callback();
  }

  remove() {
    this.removed = true;
  }
}

test("failed Razorpay checkout script load is removed and can be retried once", async () => {
  const loadRazorpayScript = createRazorpayScriptLoader();
  const previousWindow = globalThis.window;
  const previousDocument = globalThis.document;
  const scripts = [];
  globalThis.window = {};
  globalThis.document = {
    querySelector: () => scripts.find((script) => !script.removed) || null,
    createElement: () => new FakeScript(),
    body: {
      appendChild(script) {
        scripts.push(script);
        queueMicrotask(() => {
          if (scripts.length === 1) {
            script.dispatch("error");
          } else {
            globalThis.window.Razorpay = class RazorpayMock {};
            script.dispatch("load");
          }
        });
      },
    },
  };

  try {
    assert.equal(await loadRazorpayScript(), false);
    assert.equal(scripts[0].removed, true);

    const firstRetry = loadRazorpayScript();
    const concurrentRetry = loadRazorpayScript();
    assert.strictEqual(firstRetry, concurrentRetry);
    assert.equal(await firstRetry, true);
    assert.equal(scripts.length, 2);
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});

test("stalled Razorpay checkout script load times out and clears the shared retry lock", async () => {
  const loadRazorpayScript = createRazorpayScriptLoader();
  const previousWindow = globalThis.window;
  const previousDocument = globalThis.document;
  const scripts = [];
  globalThis.window = {};
  globalThis.document = {
    querySelector: () => scripts.find((script) => !script.removed) || null,
    createElement: () => new FakeScript(),
    body: { appendChild: (script) => scripts.push(script) },
  };

  try {
    assert.equal(await loadRazorpayScript({ timeoutMs: 5 }), false);
    assert.equal(scripts[0].removed, true);
    assert.equal(await loadRazorpayScript({ timeoutMs: 5 }), false);
    assert.equal(scripts.length, 2);
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});
