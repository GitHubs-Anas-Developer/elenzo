"use client";

import Link from "next/link";
import { Card, Skeleton } from "antd";

const TONE_MAP = {
  primary: {
    bg: "bg-[#EFF6FF]",
    text: "text-[#0755E9]",
    ring: "ring-[#0755E9]/10",
  },
  indigo: {
    bg: "bg-indigo-50",
    text: "text-indigo-600",
    ring: "ring-indigo-600/10",
  },
  emerald: {
    bg: "bg-emerald-50",
    text: "text-emerald-600",
    ring: "ring-emerald-600/10",
  },
  sky: {
    bg: "bg-sky-50",
    text: "text-sky-600",
    ring: "ring-sky-600/10",
  },
  amber: {
    bg: "bg-amber-50",
    text: "text-amber-600",
    ring: "ring-amber-600/10",
  },
  rose: {
    bg: "bg-rose-50",
    text: "text-rose-600",
    ring: "ring-rose-600/10",
  },
  orange: {
    bg: "bg-orange-50",
    text: "text-orange-600",
    ring: "ring-orange-600/10",
  },
  slate: {
    bg: "bg-slate-100",
    text: "text-[#475569]",
    ring: "ring-slate-400/10",
  },
};

export default function AdminStatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = "primary",
  href,
  loading = false,
  className = "",
}) {
  const palette = TONE_MAP[tone] || TONE_MAP.primary;

  const cardBody = (
    <Card
      className={`h-full !border-[#E2E8F0] transition-all duration-200 ${
        href
          ? "group-hover:-translate-y-0.5 group-hover:!border-[#0755E9]/35 group-hover:shadow-[0_8px_20px_rgba(8,43,112,0.07)]"
          : ""
      } ${className}`}
      styles={{ body: { padding: "18px 20px" } }}
    >
      {loading ? (
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 space-y-2.5">
            <Skeleton.Input active size="small" style={{ width: "55%", height: 14 }} />
            <Skeleton.Input active size="default" style={{ width: "45%", height: 28 }} />
            <Skeleton.Input active size="small" style={{ width: "70%", height: 12 }} />
          </div>
          <Skeleton.Avatar active shape="square" size={40} style={{ borderRadius: 12 }} />
        </div>
      ) : (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-bold uppercase tracking-[0.06em] text-[#64748B]">
              {title}
            </p>
            <p className="mt-1.5 truncate text-2xl font-extrabold tracking-tight tabular-nums text-[#101828]">
              {value}
            </p>
            {subtitle && (
              <p className="mt-1 truncate text-xs text-[#64748B]">{subtitle}</p>
            )}
          </div>

          {Icon && (
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${palette.bg} ${palette.text} ${palette.ring}`}
            >
              <Icon size={19} strokeWidth={2} />
            </span>
          )}
        </div>
      )}
    </Card>
  );

  if (href) {
    return (
      <Link href={href} className="group block h-full">
        {cardBody}
      </Link>
    );
  }

  return cardBody;
}
