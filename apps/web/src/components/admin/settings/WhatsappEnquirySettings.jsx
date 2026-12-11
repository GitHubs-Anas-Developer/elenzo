"use client";

import { useEffect, useState } from "react";
import { Alert, App as AntdApp, Button, Card, Input, Switch } from "antd";
import { MessageCircle, Save } from "lucide-react";

import storeSettingsService from "@/services/storeSettingsService";

const initialSettings = { enabled: false, phoneNumber: "" };

export default function WhatsappEnquirySettings() {
  const { notification } = AntdApp.useApp();
  const [settings, setSettings] = useState(initialSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [validationError, setValidationError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;

    const loadSettings = async () => {
      setLoading(true);
      setLoadError("");
      try {
        const response = await storeSettingsService.getAdminWhatsappSettings();
        if (active) {
          setSettings({
            enabled: response?.enabled === true,
            phoneNumber: response?.phoneNumber || "",
          });
        }
      } catch (error) {
        if (active) {
          setLoadError(
            error?.response?.data?.message ||
              "Unable to load WhatsApp enquiry settings.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadSettings();
    return () => {
      active = false;
    };
  }, [retryKey]);

  const handleSave = async () => {
    const rawNumber = settings.phoneNumber.trim();
    if (!/^[+\d\s().-]*$/.test(rawNumber)) {
      setValidationError("Use digits with an optional +, spaces, parentheses, or hyphens.");
      return;
    }

    const phoneNumber = rawNumber.replace(/\D/g, "");
    if (phoneNumber && !/^\d{8,15}$/.test(phoneNumber)) {
      setValidationError("Enter an international number with 8 to 15 digits.");
      return;
    }
    if (settings.enabled && !phoneNumber) {
      setValidationError("Add a WhatsApp number before enabling enquiries.");
      return;
    }

    try {
      setSaving(true);
      setValidationError("");
      const saved = await storeSettingsService.updateAdminWhatsappSettings({
        enabled: settings.enabled,
        phoneNumber,
      });
      setSettings({
        enabled: saved?.enabled === true,
        phoneNumber: saved?.phoneNumber || "",
      });
      notification.success({
        message: "WhatsApp settings saved",
        description: "Product enquiry settings are updated.",
      });
    } catch (error) {
      const issues = error?.response?.data?.errors;
      setValidationError(
        (Array.isArray(issues) && issues.map((issue) => issue.message).join(" ")) ||
          error?.response?.data?.message ||
          "Unable to save WhatsApp enquiry settings.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card
      className="!border-[#E2E8F0]"
      title={
        <span className="inline-flex items-center gap-2 font-bold text-[#101828]">
          <MessageCircle size={17} className="text-emerald-600" />
          WhatsApp Product Enquiries
        </span>
      }
    >
      <div className="max-w-2xl space-y-5">
        {loadError && (
          <Alert
            type="error"
            showIcon
            title={loadError}
            action={
              <Button size="small" onClick={() => setRetryKey((key) => key + 1)}>
                Retry
              </Button>
            }
          />
        )}

        <div className="flex items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
          <div>
            <p className="text-sm font-semibold text-[#101828]">
              Enable product enquiries
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              Show an “Enquire on WhatsApp” button on customer product pages.
            </p>
          </div>
          <Switch
            checked={settings.enabled}
            disabled={loading || saving || Boolean(loadError)}
            onChange={(enabled) => {
              setValidationError("");
              setSettings((current) => ({ ...current, enabled }));
            }}
            aria-label="Enable product WhatsApp enquiries"
          />
        </div>

        <div>
          <label
            htmlFor="store-whatsapp-number"
            className="mb-1.5 block text-sm font-semibold text-[#101828]"
          >
            Business WhatsApp number
          </label>
          <Input
            id="store-whatsapp-number"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={settings.phoneNumber}
            disabled={loading || saving || Boolean(loadError)}
            onChange={(event) => {
              setValidationError("");
              setSettings((current) => ({
                ...current,
                phoneNumber: event.target.value,
              }));
            }}
            placeholder="e.g. +91 98765 43210"
            maxLength={32}
            aria-describedby="store-whatsapp-number-help"
          />
          <p id="store-whatsapp-number-help" className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
            Include the country calling code. The number is offered to customers only while enquiries are enabled.
          </p>
        </div>

        {validationError && (
          <Alert type="error" showIcon title={validationError} />
        )}

        <Button
          type="primary"
          icon={<Save size={15} />}
          loading={saving}
          disabled={loading || Boolean(loadError)}
          onClick={handleSave}
        >
          Save WhatsApp Settings
        </Button>
      </div>
    </Card>
  );
}
