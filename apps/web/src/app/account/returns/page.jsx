"use client";
import DynamicImage from "@/components/common/DynamicImage";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock3, PackageCheck, RotateCcw } from "lucide-react";

import ProtectedRoute from "@/components/auth/ProtectedRoute";
import AccountShell from "@/components/account/AccountShell";
import returnService from "@/services/returnService";
import { formatCurrencyINR, formatDateTime } from "@/components/orders/orderTimelineUtils";

const STATUS_STYLE = {
  Requested: "border-amber-200 bg-amber-50 text-amber-800",
  Approved: "border-blue-200 bg-blue-50 text-blue-800",
  Rejected: "border-red-200 bg-red-50 text-red-800",
  ProductReceived: "border-cyan-200 bg-cyan-50 text-cyan-800",
  InspectionPassed: "border-indigo-200 bg-indigo-50 text-indigo-800",
  InspectionFailed: "border-red-200 bg-red-50 text-red-800",
  RefundProcessing: "border-violet-200 bg-violet-50 text-violet-800",
  Refunded: "border-emerald-200 bg-emerald-50 text-emerald-800",
};
const label = (status) => ({ Requested: "Under review", Approved: "Approved · awaiting product", ProductReceived: "Product received · inspection pending", InspectionPassed: "Inspection passed", InspectionFailed: "Inspection failed", RefundProcessing: "Refund processing", Refunded: "Refund completed" }[status] || status);

function ReturnsContent() {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReturns = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await returnService.getReturns({ page: 1, limit: 50 });
      setReturns(response?.data?.returns || []);
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to load your return requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadReturns();
    });
    return () => { active = false; };
  }, [loadReturns]);

  return (
    <AccountShell activeSection="orders" breadcrumbLabel="My Returns" title="My Returns" description="Track return approvals, parcel receipt, inspection and refund progress.">
      {loading ? <div className="grid gap-3 sm:grid-cols-2">{[0, 1, 2].map((item) => <div key={item} className="h-36 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />)}</div> : error ? <div role="alert" className="rounded-2xl border border-red-200 bg-white p-6 text-sm text-red-700">{error}<button onClick={loadReturns} className="ml-3 font-bold text-[#0755E9]">Try again</button></div> : returns.length === 0 ? <div className="rounded-2xl border border-[#E2E8F0] bg-white px-6 py-14 text-center"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#0755E9]"><RotateCcw size={24} /></span><h2 className="mt-4 text-lg font-extrabold text-[#101828]">No return requests</h2><p className="mt-1 text-sm text-[#64748B]">Eligible returns will appear here after you submit a request.</p><Link href="/account/orders" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0755E9] px-5 py-2.5 text-sm font-bold text-white">View orders <ArrowRight size={15} /></Link></div> : <div className="grid gap-3 xl:grid-cols-2">{returns.map((item) => <article key={item._id} className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 gap-3">{item.items?.[0]?.thumbnail ? <DynamicImage src={item.items[0].thumbnail} alt="" className="h-14 w-14 shrink-0 rounded-xl border border-[#E2E8F0] object-contain p-1" /> : <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#0755E9]"><PackageCheck size={22} /></span>}<div className="min-w-0"><Link href={`/account/returns/${item._id}`} className="font-extrabold text-[#101828] hover:text-[#0755E9]">{item.returnNumber}</Link><p className="mt-0.5 truncate text-xs text-[#64748B]">Order {item.order?.orderNumber || "—"} · {item.items?.[0]?.productName || "Product"}{item.items?.length > 1 ? ` +${item.items.length - 1} more` : ""}</p><p className="mt-1 text-[11px] text-[#94A3B8]">Submitted {formatDateTime(item.createdAt)}</p></div></div><span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLE[item.status] || "border-slate-200 bg-slate-50 text-slate-700"}`}>{label(item.status)}</span></div><div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-3"><span className="inline-flex items-center gap-1.5 text-xs text-[#64748B]"><Clock3 size={14} /> Updated {formatDateTime(item.updatedAt)}</span><span className="font-extrabold tabular-nums text-[#101828]">{formatCurrencyINR(item.refundAmount)}</span><Link href={`/account/returns/${item._id}`} className="inline-flex items-center gap-1 text-xs font-bold text-[#0755E9]">View timeline <ArrowRight size={14} /></Link></div></article>)}</div>}
    </AccountShell>
  );
}

export default function MyReturnsPage() {
  return <ProtectedRoute><ReturnsContent /></ProtectedRoute>;
}
