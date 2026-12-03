"use client";
import DynamicImage from "@/components/common/DynamicImage";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { AlertCircle, ArrowLeft, CheckCircle2, Clock3, ExternalLink, Image as ImageIcon, PackageCheck, RefreshCw, RotateCcw, Truck } from "lucide-react";

import ProtectedRoute from "@/components/auth/ProtectedRoute";
import AccountShell from "@/components/account/AccountShell";
import returnService from "@/services/returnService";
import { formatCurrencyINR, formatDateTime } from "@/components/orders/orderTimelineUtils";

const STATUS_LABEL = {
  Requested: "Return request submitted",
  Approved: "Return approved",
  Rejected: "Return rejected",
  ProductReceived: "Product received",
  InspectionPassed: "Inspection passed",
  InspectionFailed: "Inspection failed",
  RefundProcessing: "Refund processing",
  Refunded: "Refund completed",
};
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

function ReturnDetailsContent() {
  const params = useParams();
  const returnId = typeof params?.returnId === "string" ? params.returnId : "";
  const [returnRequest, setReturnRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingShipment, setSavingShipment] = useState(false);
  const [carrier, setCarrier] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");

  const loadReturn = useCallback(async () => {
    if (!returnId) return;
    setLoading(true);
    setError("");
    try {
      const response = await returnService.getReturn(returnId);
      const data = response?.data?.return || null;
      setReturnRequest(data);
      setCarrier(data?.returnShipment?.carrier || "");
      setTrackingNumber(data?.returnShipment?.trackingNumber || "");
      setTrackingUrl(data?.returnShipment?.trackingUrl || "");
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to load this return request.");
    } finally {
      setLoading(false);
    }
  }, [returnId]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadReturn();
    });
    return () => { active = false; };
  }, [loadReturn]);

  const submitShipment = async (event) => {
    event.preventDefault();
    if (!carrier.trim() || !trackingNumber.trim() || savingShipment) return;
    setSavingShipment(true);
    try {
      await returnService.updateShipment(returnId, {
        carrier: carrier.trim(),
        trackingNumber: trackingNumber.trim(),
        trackingUrl: trackingUrl.trim(),
        shippedAt: new Date().toISOString(),
      });
      toast.success("Return shipment saved.");
      await loadReturn();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Unable to save shipment details.");
    } finally {
      setSavingShipment(false);
    }
  };

  const history = returnRequest?.history?.length
    ? returnRequest.history
    : returnRequest ? [{ status: returnRequest.status, description: STATUS_LABEL[returnRequest.status] || returnRequest.status, timestamp: returnRequest.updatedAt || returnRequest.createdAt }] : [];

  return (
    <AccountShell activeSection="orders" breadcrumbLabel="Return details" title="Return details" description="Follow your return through review, parcel receipt, inspection and refund.">
      {loading ? <div className="space-y-4"><div className="h-32 animate-pulse rounded-2xl bg-white" /><div className="h-72 animate-pulse rounded-2xl bg-white" /></div> : error || !returnRequest ? <div role="alert" className="rounded-2xl border border-red-200 bg-white p-6 text-sm text-red-700"><AlertCircle className="mb-2" />{error || "Return not found."}<div><button onClick={loadReturn} className="mt-3 font-bold text-[#0755E9]">Try again</button></div></div> : <div className="space-y-4">
        <Link href="/account/returns" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#64748B] hover:text-[#0755E9]"><ArrowLeft size={14} /> Back to My Returns</Link>
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DCE8FB] bg-gradient-to-r from-[#EFF6FF] to-white p-5 sm:flex-row sm:items-center sm:p-6"><div><p className="text-xs font-bold uppercase tracking-[0.12em] text-[#64748B]">{returnRequest.returnNumber}</p><h1 className="mt-1 text-xl font-extrabold text-[#101828]">{STATUS_LABEL[returnRequest.status] || returnRequest.status}</h1><p className="mt-1 text-xs text-[#64748B]">Order {returnRequest.order?.orderNumber || "—"} · Submitted {formatDateTime(returnRequest.createdAt)}</p></div><div><p className="text-xs text-[#64748B]">Expected refund</p><p className="text-2xl font-extrabold text-[#0755E9]">{formatCurrencyINR(returnRequest.refundAmount)}</p></div></section>

        {returnRequest.returnInstructions && <section className="rounded-2xl border border-blue-200 bg-blue-50 p-4 sm:p-5"><h2 className="text-sm font-extrabold text-blue-900">Return instructions</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-blue-900">{returnRequest.returnInstructions}</p></section>}
        {(returnRequest.status === "Rejected" || returnRequest.status === "InspectionFailed") && <section className="rounded-2xl border border-red-200 bg-red-50 p-4"><h2 className="text-sm font-extrabold text-red-900">Update from ELENZO</h2><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-red-800">{returnRequest.adminNote || "Our team has added an update to this return."}</p></section>}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-4">
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5"><div className="mb-4 flex items-center gap-2 border-b border-[#E2E8F0] pb-3"><RotateCcw size={17} className="text-[#0755E9]" /><h2 className="font-extrabold text-[#101828]">Return timeline</h2></div><ol className="space-y-4">{history.map((event, index) => <li key={event._id || `${event.timestamp}-${index}`} className="flex gap-3"><span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${index === 0 ? "bg-[#0755E9] text-white" : "bg-[#EFF6FF] text-[#0755E9]"}`}><CheckCircle2 size={14} /></span><div className="min-w-0 flex-1 border-b border-[#E2E8F0] pb-3 last:border-0"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-bold text-[#101828]">{STATUS_LABEL[event.status] || event.status}</p><time className="text-[11px] text-[#64748B]">{formatDateTime(event.timestamp)}</time></div><p className="mt-1 text-xs leading-5 text-[#64748B]">{event.description}</p></div></li>)}</ol></section>

            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5"><div className="mb-4 flex items-center gap-2 border-b border-[#E2E8F0] pb-3"><PackageCheck size={17} className="text-[#0755E9]" /><h2 className="font-extrabold text-[#101828]">Items in this return</h2></div><div className="divide-y divide-[#E2E8F0]">{returnRequest.items?.map((item, index) => <div key={`${item.variantId}-${index}`} className="flex gap-3 py-3 first:pt-0 last:pb-0">{item.thumbnail ? <DynamicImage src={item.thumbnail} alt={item.productName} className="h-14 w-14 shrink-0 rounded-xl border border-[#E2E8F0] object-contain p-1" /> : <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#F8FAFC]"><ImageIcon size={18} /></span>}<div className="min-w-0 flex-1"><p className="font-bold text-[#101828]">{item.productName}</p><p className="text-xs text-[#64748B]">SKU {item.sku} · Quantity {item.returnQuantity}</p></div><span className="text-sm font-bold text-[#101828]">{formatCurrencyINR(item.refundAmount)}</span></div>)}</div><div className="mt-4 rounded-xl bg-[#F8FAFC] p-3"><p className="text-xs font-bold text-[#64748B]">Reason · {returnRequest.reason}</p><p className="mt-1 text-sm leading-5 text-[#101828]">{returnRequest.description || "No additional details provided."}</p></div></section>
          </div>

          <aside className="space-y-4">
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5"><div className="mb-4 flex items-center gap-2 border-b border-[#E2E8F0] pb-3"><Truck size={17} className="text-[#0755E9]" /><h2 className="font-extrabold text-[#101828]">Return parcel</h2></div>{returnRequest.returnShipment?.trackingNumber ? <div className="space-y-3"><div><p className="text-[11px] font-bold uppercase text-[#64748B]">Carrier</p><p className="mt-1 text-sm font-semibold text-[#101828]">{returnRequest.returnShipment.carrier}</p></div><div><p className="text-[11px] font-bold uppercase text-[#64748B]">Tracking number</p><p className="mt-1 break-all text-sm font-semibold text-[#101828]">{returnRequest.returnShipment.trackingNumber}</p></div><p className="text-xs text-[#64748B]">Shipped {formatDateTime(returnRequest.returnShipment.shippedAt)}</p>{returnRequest.returnShipment.trackingUrl && <a href={returnRequest.returnShipment.trackingUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-[#0755E9]">Track parcel <ExternalLink size={13} /></a>}</div> : returnRequest.status === "Approved" ? <form onSubmit={submitShipment} className="space-y-3"><p className="text-xs leading-5 text-[#64748B]">After you send the parcel using the instructions above, add the tracking details here. You can also contact customer support if you are shipping without tracking.</p><input value={carrier} onChange={(event) => setCarrier(event.target.value)} required maxLength={100} placeholder="Carrier name" className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-sm outline-none focus:border-[#0755E9]" /><input value={trackingNumber} onChange={(event) => setTrackingNumber(event.target.value)} required maxLength={120} placeholder="Tracking number" className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-sm outline-none focus:border-[#0755E9]" /><input value={trackingUrl} onChange={(event) => setTrackingUrl(event.target.value)} maxLength={500} type="url" placeholder="Tracking page URL (optional)" className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-sm outline-none focus:border-[#0755E9]" /><button disabled={savingShipment} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0755E9] px-4 text-xs font-bold text-white disabled:opacity-60">{savingShipment ? <RefreshCw size={14} className="animate-spin" /> : <Truck size={14} />}Save tracking details</button></form> : <p className="text-xs leading-5 text-[#64748B]">Return parcel tracking will appear here after approval and submission.</p>}</section>

            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5"><div className="mb-3 flex items-center gap-2"><Clock3 size={16} className="text-[#0755E9]" /><h2 className="font-extrabold text-[#101828]">Refund summary</h2></div><div className="space-y-2 text-sm"><div className="flex justify-between gap-3"><span className="text-[#64748B]">Method</span><strong>{returnRequest.refundMethod === "Manual" ? "Manual refund" : "Razorpay"}</strong></div><div className="flex justify-between gap-3"><span className="text-[#64748B]">Status</span><strong>{returnRequest.status === "Refunded" ? "Completed" : returnRequest.status === "RefundProcessing" ? "Processing" : "Not started"}</strong></div><div className="flex justify-between gap-3 border-t border-[#E2E8F0] pt-2"><span className="text-[#64748B]">Amount</span><strong className="text-[#0755E9]">{formatCurrencyINR(returnRequest.refundAmount)}</strong></div></div>{returnRequest.status === "RefundProcessing" && <p className="mt-3 rounded-lg bg-violet-50 p-3 text-xs leading-5 text-violet-800">Your refund is being processed. We will update this page once it is confirmed.</p>}{returnRequest.status === "Refunded" && <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-xs leading-5 text-emerald-800">Your refund was confirmed on {formatDateTime(returnRequest.refundedAt)}.</p>}</section>
          </aside>
        </div>
      </div>}
    </AccountShell>
  );
}

export default function ReturnDetailsPage() {
  return <ProtectedRoute><ReturnDetailsContent /></ProtectedRoute>;
}
