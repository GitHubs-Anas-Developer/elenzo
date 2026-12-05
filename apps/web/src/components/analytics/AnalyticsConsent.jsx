"use client";

import { useState, useSyncExternalStore } from "react";
import AnalyticsTracker from "./AnalyticsTracker";
import {
  getAnalyticsConsentChoice,
  setAnalyticsConsent,
} from "@/lib/analyticsTracking";

const subscribeToConsent = (callback) => {
  window.addEventListener("storage", callback);
  window.addEventListener("elenzo-analytics-consent-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("elenzo-analytics-consent-change", callback);
  };
};

export default function AnalyticsConsent() {
  const choice = useSyncExternalStore(
    subscribeToConsent,
    getAnalyticsConsentChoice,
    () => null,
  );
  const [showSettings, setShowSettings] = useState(false);

  const choose = (value) => {
    setAnalyticsConsent(value);
    setShowSettings(false);
  };

  return (
    <>
      {choice === "granted" && <AnalyticsTracker />}
      {choice === null || showSettings ? (
        <aside
          aria-label="Analytics privacy choices"
          className="fixed bottom-20 left-4 right-4 z-[70] mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-4 shadow-xl md:bottom-5"
        >
          <p className="text-sm leading-6 text-slate-700">
            ELENZO can use anonymous, first-party browsing analytics to improve
            the store. This is optional and does not include account or payment
            details. See our{" "}
            <a className="font-semibold text-[#0755E9] underline" href="/privacy-policy">
              Privacy Policy
            </a>
            .
          </p>
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => choose("denied")}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Decline
            </button>
            <button
              type="button"
              onClick={() => choose("granted")}
              className="rounded-lg bg-[#0755E9] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0645C4]"
            >
              Allow analytics
            </button>
          </div>
        </aside>
      ) : (
        <button
          type="button"
          onClick={() => setShowSettings(true)}
          className="fixed bottom-20 right-3 z-[60] rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-md hover:text-[#0755E9] md:bottom-4"
        >
          Privacy choices
        </button>
      )}
    </>
  );
}
