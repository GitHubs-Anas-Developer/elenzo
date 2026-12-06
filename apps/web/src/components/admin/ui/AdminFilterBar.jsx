"use client";

import { Button, Card, Input } from "antd";
import { RotateCcw, Search } from "lucide-react";

export default function AdminFilterBar({
  searchValue = "",
  onSearchChange,
  onSearchSubmit,
  searchPlaceholder = "Search...",
  children,
  onReset,
  hasActiveFilters = false,
  rightExtra = null,
}) {
  return (
    <Card
      className="!border-[#E2E8F0]"
      styles={{ body: { padding: "14px 16px" } }}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          {onSearchChange && (
            <div className="w-full sm:w-64 md:w-72">
              <Input
                allowClear
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                onPressEnter={(e) => onSearchSubmit?.(e.target.value)}
                prefix={<Search size={15} className="text-[#94A3B8]" />}
                placeholder={searchPlaceholder}
              />
            </div>
          )}

          {children}

          {onReset && hasActiveFilters && (
            <Button
              type="text"
              size="small"
              icon={<RotateCcw size={14} />}
              onClick={onReset}
              className="!text-xs !font-semibold !text-[#64748B] hover:!bg-[#EFF6FF] hover:!text-[#0755E9]"
            >
              Reset
            </Button>
          )}
        </div>

        {rightExtra && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {rightExtra}
          </div>
        )}
      </div>
    </Card>
  );
}
