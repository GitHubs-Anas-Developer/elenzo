export const RAZORPAY_SCRIPT_URL =
  "https://checkout.razorpay.com/v1/checkout.js";
const DEFAULT_SCRIPT_LOAD_TIMEOUT_MS = 15_000;

export const createRazorpayScriptLoader = () => {
  let razorpayScriptPromise = null;

  return ({ timeoutMs = DEFAULT_SCRIPT_LOAD_TIMEOUT_MS } = {}) => {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return Promise.resolve(false);
    }

    if (window.Razorpay) return Promise.resolve(true);
    if (razorpayScriptPromise) return razorpayScriptPromise;

    let script = document.querySelector(
      `script[src="${RAZORPAY_SCRIPT_URL}"]`,
    );
    const shouldAppend = !script;
    if (shouldAppend && !document.body) return Promise.resolve(false);
    if (!script) {
      script = document.createElement("script");
      script.src = RAZORPAY_SCRIPT_URL;
      script.async = true;
    }

    let promise;
    promise = new Promise((resolve) => {
      let timeoutHandle;
      const finish = (loaded) => {
        clearTimeout(timeoutHandle);
        script.removeEventListener("load", onLoad);
        script.removeEventListener("error", onError);

        if (!loaded) {
          if (typeof script.remove === "function") script.remove();
          else script.parentNode?.removeChild(script);
          if (razorpayScriptPromise === promise) razorpayScriptPromise = null;
        }

        resolve(loaded);
      };
      const onLoad = () => finish(Boolean(window.Razorpay));
      const onError = () => finish(false);

      script.addEventListener("load", onLoad, { once: true });
      script.addEventListener("error", onError, { once: true });
      timeoutHandle = setTimeout(() => finish(false), timeoutMs);

      if (shouldAppend) {
        if (!document.body) {
          finish(false);
          return;
        }
        document.body.appendChild(script);
      }
    });

    razorpayScriptPromise = promise;
    return promise;
  };
};

export const loadRazorpayScript = createRazorpayScriptLoader();
