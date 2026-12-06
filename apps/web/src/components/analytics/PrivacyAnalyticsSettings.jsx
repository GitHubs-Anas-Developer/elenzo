"use client";

import { useState, useSyncExternalStore } from "react";
import { CheckCircle2, ShieldCheck, SlidersHorizontal, XCircle } from "lucide-react";
import {
  getAnalyticsConsentChoice,
  setAnalyticsConsent,
  subscribeAnalyticsConsent,
} from "@/lib/analyticsTracking";

export default function PrivacyAnalyticsSettings() {
  const savedChoice = useSyncExternalStore(
    subscribeAnalyticsConsent,
    getAnalyticsConsentChoice,
    () => "unhydrated",
  );

  const [pendingSelection, setPendingSelection] = useState(null);
  const [savedFeedback, setSavedFeedback] = useState("");

  const isHydrated = savedChoice !== "unhydrated";
  const effectiveSelection =
    pendingSelection ?? (isHydrated ? savedChoice : null);

  const statusMeta = !isHydrated
    ? {
        label: "Checking preference...",
        badgeClass: "border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]",
      }
    : savedChoice === "granted"
      ? {
          label: "Accepted",
          badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
        }
      : savedChoice === "denied"
        ? {
            label: "Declined",
            badgeClass: "border-slate-200 bg-slate-100 text-[#475569]",
          }
        : {
            label: "No preference saved",
            badgeClass: "border-amber-200 bg-amber-50 text-amber-700",
          };

  const hasUnsavedChanges =
    isHydrated &&
    effectiveSelection !== null &&
    effectiveSelection !== savedChoice;

  const handleSave = (event) => {
    event.preventDefault();
    if (!effectiveSelection) return;

    const ok = setAnalyticsConsent(effectiveSelection);
    setPendingSelection(null);
    if (ok) {
      setSavedFeedback(
        effectiveSelection === "granted"
          ? "Preference saved: optional first-party analytics is now enabled."
          : "Preference saved: optional first-party analytics is now disabled.",
      );
    } else {
      setSavedFeedback(
        "Preference applied for this session. Browser storage is restricted.",
      );
    }
  };

  return (
    <section
      id="privacy-analytics-settings"
      aria-labelledby="privacy-analytics-settings-heading"
      className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs sm:p-7"
    >
      <div className="flex flex-col justify-between gap-3 border-b border-[#E2E8F0] pb-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#EFF6FF] text-[#0755E9] ring-1 ring-[#0755E9]/10">
            <SlidersHorizontal size={17} strokeWidth={2} aria-hidden="true" />
          </span>
          <div>
            <h2
              id="privacy-analytics-settings-heading"
              className="text-base font-extrabold tracking-tight text-[#101828] sm:text-lg"
            >
              Privacy &amp; Analytics Settings
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[#64748B] sm:text-sm">
              Manage your optional first-party analytics preference at any time.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <span className="text-xs font-medium text-[#64748B]">
            Current status:
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${statusMeta.badgeClass}`}
          >
            {savedChoice === "granted" && (
              <CheckCircle2 size={13} aria-hidden="true" />
            )}
            {savedChoice === "denied" && (
              <XCircle size={13} aria-hidden="true" />
            )}
            <span>{statusMeta.label}</span>
          </span>
        </div>
      </div>

      <form onSubmit={handleSave} className="mt-5 space-y-4">
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="sr-only">Analytics consent preference</legend>

          <label
            className={`flex cursor-pointer items-start gap-3 rounded-[14px] border p-4 transition ${
              effectiveSelection === "granted"
                ? "border-[#0755E9] bg-[#EFF6FF]/60 ring-2 ring-[#0755E9]/15"
                : "border-[#E2E8F0] bg-white hover:border-[#CBD5E1]"
            }`}
          >
            <input
              type="radio"
              name="elenzo-analytics-consent"
              value="granted"
              checked={effectiveSelection === "granted"}
              onChange={() => {
                setSavedFeedback("");
                setPendingSelection("granted");
              }}
              className="mt-1 h-4 w-4 shrink-0 accent-[#0755E9]"
            />
            <div className="min-w-0">
              <span className="block text-sm font-bold text-[#101828]">
                Allow Analytics
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-[#64748B]">
                Enable optional first-party browsing analytics (page views and
                shopping activity). Never collects passwords or payment card
                details.
              </span>
            </div>
          </label>

          <label
            className={`flex cursor-pointer items-start gap-3 rounded-[14px] border p-4 transition ${
              effectiveSelection === "denied"
                ? "border-[#0755E9] bg-[#EFF6FF]/60 ring-2 ring-[#0755E9]/15"
                : "border-[#E2E8F0] bg-white hover:border-[#CBD5E1]"
            }`}
          >
            <input
              type="radio"
              name="elenzo-analytics-consent"
              value="denied"
              checked={effectiveSelection === "denied"}
              onChange={() => {
                setSavedFeedback("");
                setPendingSelection("denied");
              }}
              className="mt-1 h-4 w-4 shrink-0 accent-[#0755E9]"
            />
            <div className="min-w-0">
              <span className="block text-sm font-bold text-[#101828]">
                Decline Analytics
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-[#64748B]">
                Disable optional analytics tracking and clear local analytics
                identifiers. Essential cart, checkout, and account features
                continue normally.
              </span>
            </div>
          </label>
        </fieldset>

        {savedFeedback && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-[10px] border border-[#0755E9]/20 bg-[#EFF6FF] px-3.5 py-2.5 text-xs font-semibold text-[#082B70]"
          >
            <ShieldCheck size={15} className="shrink-0 text-[#0755E9]" aria-hidden="true" />
            <span>{savedFeedback}</span>
          </div>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#64748B]">
            Changes take effect immediately across all ELENZO storefront pages.
          </p>

          <button
            type="submit"
            disabled={!isHydrated || !effectiveSelection || (!hasUnsavedChanges && savedChoice !== null)}
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-[10px] bg-[#0755E9] px-5 text-xs font-bold text-white shadow-[0_2px_6px_rgba(7,85,233,0.22)] transition hover:bg-[#0645C4] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            Save Preference
          </button>
        </div>
      </form>
    </section>
  );
}
