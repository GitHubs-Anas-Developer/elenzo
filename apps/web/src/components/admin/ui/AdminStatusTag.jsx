"use client";

import { Tag } from "antd";
import {
  ORDER_STATUS_COLORS,
  PAYMENT_STATUS_COLORS,
  REFUND_STATUS_COLORS,
  RETURN_STATUS_COLORS,
  SHIPMENT_STATUS_COLORS,
  formatStatusLabel,
} from "./adminTokens";

const TYPE_MAP = {
  order: ORDER_STATUS_COLORS,
  payment: PAYMENT_STATUS_COLORS,
  return: RETURN_STATUS_COLORS,
  refund: REFUND_STATUS_COLORS,
  shipment: SHIPMENT_STATUS_COLORS,
};

export default function AdminStatusTag({
  type = "order",
  value,
  label,
  className = "",
}) {
  const palette = TYPE_MAP[type] || {};
  const color = palette[value] || "default";
  const displayLabel = label ?? formatStatusLabel(value);

  return (
    <Tag
      color={color}
      className={`!m-0 !inline-flex !items-center !rounded-full !px-2.5 !py-0.5 !text-[11px] !font-semibold ${className}`}
    >
      {displayLabel}
    </Tag>
  );
}
