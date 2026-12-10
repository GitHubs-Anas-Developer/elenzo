"use client";

import { Button, Card, Empty, Input, Select, Tag, Tooltip } from "antd";
import { ArrowDown, ArrowUp, Plus, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import {
  PRODUCT_HIGHLIGHT_ICONS,
  getHighlightIconComponent,
} from "@/components/products/productHighlightIcons";

const QUICK_HIGHLIGHT_PRESETS = [
  { text: "Fast USB-C charging support", icon: "BatteryCharging" },
  { text: "Bluetooth 5.3 low-latency wireless", icon: "Bluetooth" },
  { text: "1-year official brand warranty", icon: "ShieldCheck" },
  { text: "Universal Android & iOS compatibility", icon: "Smartphone" },
];

export default function ProductHighlightsSection({
  highlights = [],
  onAdd,
  onChange,
  onRemove,
  onMove,
  onQuickAdd,
  onRegenerate,
  regenerating = false,
  error = "",
}) {
  const iconOptions = PRODUCT_HIGHLIGHT_ICONS.map(({ key, label, Icon }) => ({
    value: key,
    label: (
      <span className="inline-flex items-center gap-2">
        <Icon size={14} className="text-[#0755E9]" />
        <span>{label}</span>
      </span>
    ),
  }));

  return (
    <Card
      className="!border-[#E2E8F0] shadow-xs"
      title={
        <div className="flex flex-wrap items-center justify-between gap-3 py-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#0755E9]">
              <Sparkles size={17} />
            </div>
            <div>
              <h2 className="!m-0 text-base font-bold text-[#101828]">
                Product Highlights
              </h2>
              <p className="mt-0.5 text-xs font-normal text-[#64748B]">
                Add scannable key selling points with optional icons (shown at the top of the product page).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onRegenerate && (
              <Button
                icon={<RefreshCw size={14} className={regenerating ? "animate-spin" : ""} />}
                loading={regenerating}
                onClick={onRegenerate}
              >
                Regenerate
              </Button>
            )}
            <Button type="primary" ghost icon={<Plus size={15} />} onClick={onAdd}>
              Add Highlight
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Quick Highlight Presets */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
          <span className="text-xs font-semibold text-[#64748B]">
            Quick add:
          </span>
          {QUICK_HIGHLIGHT_PRESETS.map((preset) => {
            const exists = highlights.some(
              (item) =>
                item.text?.trim().toLowerCase() === preset.text.toLowerCase(),
            );
            return (
              <Tag
                key={preset.text}
                color={exists ? "blue" : "default"}
                onClick={() => !exists && onQuickAdd?.(preset)}
                className={`!m-0 select-none ${
                  exists
                    ? "opacity-60"
                    : "cursor-pointer hover:!border-[#0755E9] hover:!text-[#0755E9]"
                }`}
              >
                {exists ? preset.text : `+ ${preset.text}`}
              </Tag>
            );
          })}
        </div>

        {highlights.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="No product highlights added yet. Add key features customers should notice first."
          />
        ) : (
          <div className="space-y-3">
            {highlights.map((item, index) => {
              const IconPreview = getHighlightIconComponent(item.icon);
              const isEmptyText = !String(item.text || "").trim();

              return (
                <div
                  key={index}
                  className="grid grid-cols-1 items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5 md:grid-cols-[200px_1fr_auto]"
                >
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                      Icon
                    </label>
                    <Select
                      className="w-full"
                      value={item.icon || "CheckCircle2"}
                      onChange={(val) => onChange(index, "icon", val)}
                      options={iconOptions}
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label className="!mb-0 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                        <IconPreview size={13} className="text-[#0755E9]" />
                        <span>Highlight #{index + 1}</span>
                      </label>
                      <span className="text-[11px] text-[#94A3B8]">
                        {(item.text || "").length}/220
                      </span>
                    </div>
                    <Input
                      maxLength={220}
                      value={item.text}
                      status={error && isEmptyText ? "error" : undefined}
                      onChange={(e) => onChange(index, "text", e.target.value)}
                      placeholder="e.g. Up to 40 hours total playback with fast USB-C charging"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 md:pt-6">
                    <Tooltip title="Move up">
                      <Button
                        size="small"
                        icon={<ArrowUp size={14} />}
                        disabled={index === 0}
                        onClick={() => onMove?.(index, index - 1)}
                        aria-label={`Move highlight ${index + 1} up`}
                      />
                    </Tooltip>
                    <Tooltip title="Move down">
                      <Button
                        size="small"
                        icon={<ArrowDown size={14} />}
                        disabled={index === highlights.length - 1}
                        onClick={() => onMove?.(index, index + 1)}
                        aria-label={`Move highlight ${index + 1} down`}
                      />
                    </Tooltip>
                    <Tooltip title="Remove highlight">
                      <Button
                        size="small"
                        danger
                        icon={<Trash2 size={14} />}
                        onClick={() => onRemove(index)}
                        aria-label={`Remove highlight ${index + 1}`}
                      />
                    </Tooltip>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {error && (
          <p className="text-xs font-medium text-red-600">{error}</p>
        )}
      </div>
    </Card>
  );
}
