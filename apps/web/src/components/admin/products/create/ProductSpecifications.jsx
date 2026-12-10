"use client";

import { Button, Card, Empty, Input, Tag, Tooltip } from "antd";
import {
  ArrowDown,
  ArrowUp,
  FolderPlus,
  ListChecks,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";

const QUICK_GROUP_PRESETS = [
  {
    groupName: "General",
    items: [
      { name: "Brand", value: "" },
      { name: "Model", value: "" },
    ],
  },
  {
    groupName: "Display & Design",
    items: [
      { name: "Display Size", value: "" },
      { name: "Build Material", value: "" },
    ],
  },
  {
    groupName: "Performance & Hardware",
    items: [
      { name: "Processor", value: "" },
      { name: "Memory / Storage", value: "" },
    ],
  },
  {
    groupName: "Battery & Charging",
    items: [
      { name: "Battery Capacity", value: "" },
      { name: "Charging Port", value: "" },
    ],
  },
  {
    groupName: "Connectivity",
    items: [
      { name: "Bluetooth Version", value: "" },
      { name: "Wireless Range", value: "" },
    ],
  },
  {
    groupName: "Audio & Features",
    items: [
      { name: "Driver Size", value: "" },
      { name: "Noise Cancellation", value: "" },
    ],
  },
];

export default function ProductSpecifications({
  specificationGroups = [],
  onAddGroup,
  onRemoveGroup,
  onMoveGroup,
  onGroupNameChange,
  onAddAttribute,
  onAttributeChange,
  onRemoveAttribute,
  onMoveAttribute,
  onQuickAddGroup,
  onRegenerate,
  regenerating = false,
  error = "",
}) {
  return (
    <Card
      className="!border-[#E2E8F0] shadow-xs"
      title={
        <div className="flex flex-wrap items-center justify-between gap-3 py-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#0755E9]">
              <ListChecks size={17} />
            </div>
            <div>
              <h2 className="!m-0 text-base font-bold text-[#101828]">
                Structured Product Specifications
              </h2>
              <p className="mt-0.5 text-xs font-normal text-[#64748B]">
                Organize technical specifications into groups (like Amazon &amp; Flipkart) with ordered attributes.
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
            <Button
              type="primary"
              ghost
              icon={<FolderPlus size={15} />}
              onClick={onAddGroup}
            >
              Add Group
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Quick Group Presets */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
          <span className="text-xs font-semibold text-[#64748B]">
            Quick add group:
          </span>
          {QUICK_GROUP_PRESETS.map((preset) => {
            const exists = specificationGroups.some(
              (group) =>
                group.groupName?.trim().toLowerCase() ===
                preset.groupName.toLowerCase(),
            );

            return (
              <Tag
                key={preset.groupName}
                color={exists ? "blue" : "default"}
                onClick={() => !exists && onQuickAddGroup?.(preset)}
                className={`!m-0 select-none ${
                  exists
                    ? "opacity-60"
                    : "cursor-pointer hover:!border-[#0755E9] hover:!text-[#0755E9]"
                }`}
              >
                {exists ? preset.groupName : `+ ${preset.groupName}`}
              </Tag>
            );
          })}
        </div>

        {specificationGroups.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="No specification groups added yet."
          />
        ) : (
          <div className="space-y-4">
            {specificationGroups.map((group, groupIndex) => {
              const items = Array.isArray(group.items) ? group.items : [];
              const hasItemsWithoutGroupName =
                !String(group.groupName || "").trim() &&
                items.some(
                  (item) =>
                    String(item.name || "").trim() ||
                    String(item.value || "").trim(),
                );

              return (
                <div
                  key={groupIndex}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/60 p-4"
                >
                  {/* Group Header */}
                  <div className="flex flex-col gap-3 border-b border-[#E2E8F0] pb-3.5 sm:flex-row sm:items-end sm:justify-between">
                    <div className="flex-1">
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
                        Specification Group #{groupIndex + 1}
                      </label>
                      <Input
                        maxLength={80}
                        value={group.groupName}
                        status={hasItemsWithoutGroupName ? "error" : undefined}
                        onChange={(e) =>
                          onGroupNameChange(groupIndex, e.target.value)
                        }
                        placeholder="e.g. Display & Design, Battery & Charging, Connectivity"
                      />
                      {hasItemsWithoutGroupName && (
                        <p className="mt-1 text-xs text-red-600">
                          Enter a group name for these specifications.
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        size="small"
                        type="primary"
                        ghost
                        icon={<Plus size={13} />}
                        onClick={() => onAddAttribute(groupIndex)}
                      >
                        Add Attribute
                      </Button>
                      <Tooltip title="Move group up">
                        <Button
                          size="small"
                          icon={<ArrowUp size={13} />}
                          disabled={groupIndex === 0}
                          onClick={() =>
                            onMoveGroup?.(groupIndex, groupIndex - 1)
                          }
                          aria-label={`Move group ${groupIndex + 1} up`}
                        />
                      </Tooltip>
                      <Tooltip title="Move group down">
                        <Button
                          size="small"
                          icon={<ArrowDown size={13} />}
                          disabled={
                            groupIndex === specificationGroups.length - 1
                          }
                          onClick={() =>
                            onMoveGroup?.(groupIndex, groupIndex + 1)
                          }
                          aria-label={`Move group ${groupIndex + 1} down`}
                        />
                      </Tooltip>
                      <Tooltip title="Remove group">
                        <Button
                          size="small"
                          danger
                          icon={<Trash2 size={13} />}
                          disabled={specificationGroups.length === 1}
                          onClick={() => onRemoveGroup(groupIndex)}
                          aria-label={`Remove group ${groupIndex + 1}`}
                        />
                      </Tooltip>
                    </div>
                  </div>

                  {/* Group Attribute Rows */}
                  <div className="mt-3.5 space-y-2.5">
                    {items.length === 0 ? (
                      <p className="py-2 text-xs text-[#64748B]">
                        No attributes in this group yet. Click &ldquo;Add Attribute&rdquo; above.
                      </p>
                    ) : (
                      items.map((item, itemIndex) => {
                        const hasNameOnly =
                          Boolean(String(item.name || "").trim()) &&
                          !String(item.value || "").trim();
                        const hasValueOnly =
                          !String(item.name || "").trim() &&
                          Boolean(String(item.value || "").trim());

                        return (
                          <div
                            key={itemIndex}
                            className="grid grid-cols-1 items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3 md:grid-cols-[1fr_1fr_auto]"
                          >
                            <div>
                              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                                Attribute Name
                              </label>
                              <Input
                                maxLength={80}
                                value={item.name}
                                status={hasValueOnly ? "error" : undefined}
                                onChange={(e) =>
                                  onAttributeChange(
                                    groupIndex,
                                    itemIndex,
                                    "name",
                                    e.target.value,
                                  )
                                }
                                placeholder="e.g. Bluetooth Version"
                              />
                              {hasValueOnly && (
                                <p className="mt-1 text-xs text-red-600">
                                  Enter an attribute name.
                                </p>
                              )}
                            </div>

                            <div>
                              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                                Attribute Value
                              </label>
                              <Input
                                maxLength={400}
                                value={item.value}
                                status={hasNameOnly ? "error" : undefined}
                                onChange={(e) =>
                                  onAttributeChange(
                                    groupIndex,
                                    itemIndex,
                                    "value",
                                    e.target.value,
                                  )
                                }
                                placeholder="e.g. v5.3 with Low Latency Mode"
                              />
                              {hasNameOnly && (
                                <p className="mt-1 text-xs text-red-600">
                                  Enter an attribute value.
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 md:pt-6">
                              <Tooltip title="Move attribute up">
                                <Button
                                  size="small"
                                  icon={<ArrowUp size={13} />}
                                  disabled={itemIndex === 0}
                                  onClick={() =>
                                    onMoveAttribute?.(
                                      groupIndex,
                                      itemIndex,
                                      itemIndex - 1,
                                    )
                                  }
                                  aria-label={`Move attribute ${itemIndex + 1} up`}
                                />
                              </Tooltip>
                              <Tooltip title="Move attribute down">
                                <Button
                                  size="small"
                                  icon={<ArrowDown size={13} />}
                                  disabled={itemIndex === items.length - 1}
                                  onClick={() =>
                                    onMoveAttribute?.(
                                      groupIndex,
                                      itemIndex,
                                      itemIndex + 1,
                                    )
                                  }
                                  aria-label={`Move attribute ${itemIndex + 1} down`}
                                />
                              </Tooltip>
                              <Tooltip title="Remove attribute">
                                <Button
                                  size="small"
                                  danger
                                  icon={<Trash2 size={13} />}
                                  disabled={items.length === 1}
                                  onClick={() =>
                                    onRemoveAttribute(groupIndex, itemIndex)
                                  }
                                  aria-label={`Remove attribute ${itemIndex + 1}`}
                                />
                              </Tooltip>
                            </div>
                          </div>
                        );
                      })
                    )}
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
