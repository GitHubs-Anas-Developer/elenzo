"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import AnalyticsTracker from "./AnalyticsTracker";
import {
  getAnalyticsConsentChoice,
  setAnalyticsConsent,
  subscribeAnalyticsConsent,
} from "@/lib/analyticsTracking";

export default function AnalyticsConsent() {
  const choice = useSyncExternalStore(
    subscribeAnalyticsConsent,
    getAnalyticsConsentChoice,
    () => "unhydrated",
  );

  const choose = (value) => {
    setAnalyticsConsent(value);
  };

  return (
    <>
      {choice === "granted" && <AnalyticsTracker />}
      {choice === null && (
        <aside
          aria-label="Analytics privacy choices"
          className="fixed bottom-20 left-3 right-3 z-[70] mx-auto max-w-[560px] rounded-[14px] border border-[#E2E8F0] bg-white/95 p-4 shadow-[0_18px_44px_rgba(16,24,40,0.14)] backdrop-blur-md sm:left-4 sm:right-4 sm:p-5 md:bottom-5"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#EFF6FF] text-[#0755E9] ring-1 ring-[#0755E9]/10">
              <ShieldCheck size={18} strokeWidth={2} aria-hidden="true" />
            </span>

            <div className="min-w-0 space-y-1.5">
              <h2 className="text-sm font-bold tracking-tight text-[#101828]">
                Privacy &amp; Store Analytics
              </h2>
              <p className="text-xs leading-relaxed text-[#64748B] sm:text-[13px]">
                Help us improve your shopping experience. ELENZO uses optional,
                first-party analytics to understand how visitors interact with
                our store, including page views and browsing activity.
              </p>
              <p className="text-xs leading-relaxed text-[#64748B] sm:text-[13px]">
                Analytics is enabled only with your consent. It is not used to
                collect your account passwords or payment card details. You can
                accept or decline analytics at any time.
              </p>
              <p className="text-xs leading-relaxed text-[#64748B] sm:text-[13px]">
                Read our{" "}
                <Link
                  className="font-semibold text-[#0755E9] underline decoration-[#0755E9]/40 underline-offset-2 hover:text-[#0645C4]"
                  href="/privacy-policy"
                >
                  Privacy Policy
                </Link>{" "}
                to learn more about how we handle your information.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={() => choose("denied")}
              className="inline-flex h-10 items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-white px-4 text-xs font-semibold text-[#101828] transition hover:border-[#CBD5E1] hover:bg-[#F8FAFC] sm:text-sm"
            >
              Decline
            </button>
            <button
              type="button"
              onClick={() => choose("granted")}
              className="inline-flex h-10 items-center justify-center rounded-[10px] bg-[#0755E9] px-4 text-xs font-semibold text-white shadow-[0_2px_6px_rgba(7,85,233,0.22)] transition hover:bg-[#0645C4] sm:text-sm"
            >
              Allow Analytics
            </button>
          </div>
        </aside>
      )}
    </>
  );
}
