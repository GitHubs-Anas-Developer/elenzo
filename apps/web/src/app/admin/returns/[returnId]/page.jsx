"use client";
import DynamicImage from "@/components/common/DynamicImage";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Alert, App as AntdApp, Button, Card, Checkbox, Input, Modal, Tag } from "antd";
import { ArrowLeft, CheckCircle2, ExternalLink, Image as ImageIcon, PackageCheck, RotateCcw, ShieldCheck, Truck } from "lucide-react";

import AdminPageHeader from "@/components/admin/layout/AdminPageHeader";
import adminReturnService from "@/services/adminReturnService";

const { TextArea } = Input;
const money = (amount) => `₹${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const dateTime = (value) => value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—";
const STATUS_COLORS = { Requested: "gold", Approved: "blue", Rejected: "red", ProductReceived: "cyan", InspectionPassed: "geekblue", InspectionFailed: "volcano", RefundProcessing: "purple", Refunded: "green" };
const STATUS_LABELS = { Requested: "Pending review", Approved: "Approved · awaiting product", Rejected: "Rejected", ProductReceived: "Product received · inspection pending", InspectionPassed: "Inspection passed", InspectionFailed: "Inspection failed", RefundProcessing: "Refund processing", Refunded: "Refunded" };

function DetailCard({ title, icon: Icon, children }) {
  return <Card className="!border-[#E2E8F0]"><div className="mb-4 flex items-center gap-2.5 border-b border-[#E2E8F0] pb-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#0755E9]"><Icon size={17} /></span><h2 className="text-sm font-extrabold text-[#101828]">{title}</h2></div>{children}</Card>;
}

function Info({ label, value, className = "" }) {
  return <div className={`min-w-0 ${className}`}><p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">{label}</p><p className="mt-1 break-words text-sm font-semibold text-[#101828]">{value || "—"}</p></div>;
}

export default function AdminReturnDetailsPage() {
  const params = useParams();
  const returnId = typeof params?.returnId === "string" ? params.returnId : "";
  const { notification, modal } = AntdApp.useApp();
  const [returnRequest, setReturnRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [action, setAction] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [instructions, setInstructions] = useState("");
  const [parcelNote, setParcelNote] = useState("");
  const [restockEligible, setRestockEligible] = useState(false);
  const [manualConfirmed, setManualConfirmed] = useState(false);
  const [syncingRefund, setSyncingRefund] = useState(false);

  const loadReturn = useCallback(async () => {
    if (!returnId) return;
    setLoading(true);
    setError("");
    try {
      const response = await adminReturnService.getReturn(returnId);
      const result = response?.data?.return || null;
      setReturnRequest(result);
      setInstructions(result?.returnInstructions || "Please pack the item securely and contact ELENZO support with this return reference for the manual return address and carrier instructions.");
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

  const beginAction = (nextAction) => {
    setAction(nextAction);
    setAdminNote("");
    setParcelNote("");
    setManualConfirmed(false);
    setRestockEligible(false);
    if (nextAction === "restore") {
      modal.confirm({ title: "Restore returned stock?", content: "This adds the inspected quantity back to inventory and records the return reference in inventory history.", okText: "Restore stock", okButtonProps: { danger: false }, onOk: () => performAction("restore") });
      setAction("");
    }
  };

  const performAction = async (forcedAction = action) => {
    if (!returnRequest || busy) return;
    if (forcedAction === "reject" && !adminNote.trim()) return notification.error({ message: "Add a rejection reason" });
    if (forcedAction === "inspect_fail" && !adminNote.trim()) return notification.error({ message: "Add an inspection failure reason" });
    if (forcedAction === "refund" && returnRequest.refundMethod === "Manual" && !manualConfirmed) return notification.error({ message: "Confirm the manual transfer first" });
    setBusy(true);
    try {
      if (forcedAction === "approve") await adminReturnService.reviewReturn(returnId, { status: "Approved", returnInstructions: instructions.trim() });
      if (forcedAction === "reject") await adminReturnService.reviewReturn(returnId, { status: "Rejected", adminNote: adminNote.trim() });
      if (forcedAction === "received") await adminReturnService.markReceived(returnId, parcelNote.trim());
      if (forcedAction === "inspect_pass") await adminReturnService.inspectReturn(returnId, { status: "InspectionPassed", restockEligible });
      if (forcedAction === "inspect_fail") await adminReturnService.inspectReturn(returnId, { status: "InspectionFailed", adminNote: adminNote.trim() });
      if (forcedAction === "restore") await adminReturnService.restoreStock(returnId);
      if (forcedAction === "refund") await adminReturnService.processReturnRefund(returnId, { manualRefundConfirmed: returnRequest.refundMethod === "Manual", reason: adminNote.trim() });
      notification.success({ message: "Return updated", description: `The ${forcedAction.replaceAll("_", " ")} action was saved.` });
      setAction("");
      await loadReturn();
    } catch (err) {
      notification.error({ message: "Action failed", description: err?.response?.data?.message || "Unable to update this return." });
    } finally {
      setBusy(false);
    }
  };

  const syncRefund = async () => {
    if (syncingRefund) return;
    setSyncingRefund(true);
    try {
      const response = await adminReturnService.syncRefund(returnId);
      notification.success({ message: "Razorpay status checked", description: response?.message || "The refund status was synchronized." });
      await loadReturn();
    } catch (err) {
      notification.error({ message: "Refund sync needs attention", description: err?.response?.data?.message || "Unable to check Razorpay status." });
    } finally {
      setSyncingRefund(false);
    }
  };

  const itemCount = (returnRequest?.items || []).reduce((sum, item) => sum + Number(item.returnQuantity || 0), 0);
  const deliveredAt = returnRequest?.order?.deliveredAt;
  const eligibilityDeadline = deliveredAt ? new Date(new Date(deliveredAt).getTime() + 7 * 86400000) : null;
  const eligibilityText = !eligibilityDeadline
    ? "Delivery date unavailable"
    : `Delivered ${dateTime(deliveredAt)} · request ${new Date(returnRequest.createdAt).getTime() <= eligibilityDeadline.getTime() ? "was submitted within the 7-day window" : "was submitted after the 7-day window"}`;
  const refund = returnRequest?.paymentRefund;

  return (
    <div className="space-y-5">
      <AdminPageHeader title={returnRequest?.returnNumber || "Return details"} subtitle="Review customer evidence, parcel tracking, inspection and refund history." extra={<div className="flex gap-2"><Button icon={<RotateCcw size={14} />} onClick={loadReturn}>Refresh</Button><Link href="/admin/returns"><Button icon={<ArrowLeft size={14} />}>All returns</Button></Link></div>} />
      {error && <Alert type="error" showIcon title={error} action={<Button size="small" onClick={loadReturn}>Retry</Button>} />}
      {loading ? <Card className="animate-pulse !border-[#E2E8F0]"><div className="h-6 w-56 rounded bg-slate-100" /><div className="mt-5 h-32 rounded bg-slate-50" /></Card> : returnRequest && <>
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#DCE8FB] bg-gradient-to-r from-[#EFF6FF] to-white p-5 sm:flex-row sm:items-center"><div><p className="text-xs font-bold uppercase tracking-[0.12em] text-[#64748B]">Current status</p><div className="mt-2 flex flex-wrap items-center gap-3"><Tag color={STATUS_COLORS[returnRequest.status]} className="!m-0 !px-3 !py-1 text-sm font-bold">{STATUS_LABELS[returnRequest.status] || returnRequest.status}</Tag><span className="text-sm text-[#64748B]">Submitted {dateTime(returnRequest.createdAt)}</span></div></div><div className="text-left sm:text-right"><p className="text-xs text-[#64748B]">Eligible refund amount</p><p className="text-2xl font-extrabold tabular-nums text-[#0755E9]">{money(returnRequest.refundAmount)}</p></div></div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <DetailCard title="Request and order" icon={RotateCcw}><div className="grid grid-cols-2 gap-x-5 gap-y-4"><Info label="Return request ID" value={returnRequest.returnNumber} /><Info label="Order number" value={returnRequest.order?.orderNumber} /><Info label="Request date" value={dateTime(returnRequest.createdAt)} /><Info label="Delivery date" value={dateTime(deliveredAt)} /><Info label="Original order amount" value={money(returnRequest.order?.totalAmount)} /><Info label="Return amount" value={money(returnRequest.refundAmount)} /><Info label="Eligibility" value={eligibilityText} className="col-span-2" /></div><div className="mt-4 rounded-xl bg-[#F8FAFC] p-3"><p className="text-xs font-bold text-[#64748B]">Reason · {returnRequest.reason}</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#101828]">{returnRequest.description || "No additional customer description."}</p></div></DetailCard>

          <DetailCard title="Customer" icon={ShieldCheck}><div className="grid grid-cols-2 gap-x-5 gap-y-4"><Info label="Name" value={returnRequest.user?.name} /><Info label="Email" value={returnRequest.user?.email} /><Info label="Phone" value={returnRequest.user?.phone} /><Info label="Payment method" value={returnRequest.order?.paymentMethod === "COD" ? "Cash on delivery" : "Online · Razorpay"} /></div><div className="mt-4 rounded-xl border border-[#E2E8F0] p-3"><p className="text-xs font-bold text-[#64748B]">Admin notes</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#101828]">{returnRequest.adminNote || "No admin notes recorded."}</p></div>{returnRequest.returnInstructions && <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50 p-3"><p className="text-xs font-bold text-blue-800">Return instructions sent</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-blue-900">{returnRequest.returnInstructions}</p></div>}</DetailCard>

          <DetailCard title={`Returned products · ${itemCount} ${itemCount === 1 ? "unit" : "units"}`} icon={PackageCheck}><div className="space-y-3">{returnRequest.items?.map((item, index) => <div key={`${item.variantId}-${index}`} className="flex gap-3 rounded-xl border border-[#E2E8F0] p-3">{item.thumbnail ? <DynamicImage src={item.thumbnail} alt={item.productName} className="h-16 w-16 shrink-0 rounded-lg border border-[#E2E8F0] object-contain p-1" /> : <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-[#F8FAFC]"><ImageIcon size={18} className="text-slate-400" /></div>}<div className="min-w-0 flex-1"><p className="font-bold text-[#101828]">{item.productName}</p><p className="mt-0.5 text-xs text-[#64748B]">SKU {item.sku} · Qty {item.returnQuantity} of {item.orderedQuantity}</p><p className="mt-1 text-xs text-[#64748B]">Variant: {Object.entries(item.attributes || {}).map(([key, value]) => `${key}: ${value}`).join(" · ") || "—"}</p></div><p className="shrink-0 text-sm font-bold">{money(item.refundAmount)}</p></div>)}</div></DetailCard>

          <DetailCard title="Return parcel" icon={Truck}><div className="grid grid-cols-2 gap-x-5 gap-y-4"><Info label="Carrier" value={returnRequest.returnShipment?.carrier} /><Info label="Tracking number" value={returnRequest.returnShipment?.trackingNumber} /><Info label="Shipped on" value={dateTime(returnRequest.returnShipment?.shippedAt)} /><Info label="Received on" value={dateTime(returnRequest.receivedAt)} /><Info label="Parcel note" value={returnRequest.receivedParcelNote} className="col-span-2" /></div>{returnRequest.returnShipment?.trackingUrl && <a href={returnRequest.returnShipment.trackingUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#0755E9]">Open tracking page <ExternalLink size={13} /></a>}{!returnRequest.returnShipment?.trackingNumber && returnRequest.status === "Approved" && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">The customer can record the carrier and tracking number from their return details page. Manual receipt is also available.</p>}</DetailCard>

          <DetailCard title={`Customer images · ${returnRequest.images?.length || 0}`} icon={ImageIcon}><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{returnRequest.images?.map((image) => <a key={image.publicId} href={image.url} target="_blank" rel="noreferrer" className="group overflow-hidden rounded-xl border border-[#E2E8F0]"><DynamicImage src={image.url} alt="Customer return evidence" className="aspect-square w-full object-cover transition group-hover:scale-[1.02]" /></a>)}</div>{!returnRequest.images?.length && <p className="text-sm text-[#64748B]">No return images were uploaded.</p>}</DetailCard>

          <DetailCard title="Refund" icon={CheckCircle2}><div className="grid grid-cols-2 gap-x-5 gap-y-4"><Info label="Method" value={returnRequest.refundMethod} /><Info label="Return status" value={returnRequest.status === "Refunded" ? "Refund completed" : returnRequest.status === "RefundProcessing" ? "Processing" : "Not started"} /><Info label="Refund amount" value={money(returnRequest.refundAmount)} /><Info label="Refund record" value={refund?._id ? `Attempt ${refund.attempt || 1} · ${refund.status}` : "No refund attempt"} /><Info label="Provider reference" value={refund?.providerRefundId || (refund?.provider === "Manual" ? "Manual transfer" : "Pending provider confirmation")} className="col-span-2" />{refund?.failureReason && <Info label="Failure / attention" value={refund.failureReason} className="col-span-2" />}</div>{returnRequest.status === "RefundProcessing" && <Alert className="mt-4" type="info" showIcon title="The refund is awaiting provider confirmation. The return will move to Refunded only after Razorpay confirms it." />}</DetailCard>
        </div>

        <DetailCard title="Return history" icon={RotateCcw}><ol className="space-y-4">{(returnRequest.history || []).map((event, index) => <li key={event._id || `${event.timestamp}-${index}`} className="relative flex gap-3"><span className={`mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${index === 0 ? "bg-[#0755E9] text-white" : "bg-[#EFF6FF] text-[#0755E9]"}`}><CheckCircle2 size={14} /></span><div className="min-w-0 flex-1 border-b border-[#E2E8F0] pb-3 last:border-0"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-bold text-[#101828]">{STATUS_LABELS[event.status] || event.status}</p><time className="text-xs text-[#64748B]">{dateTime(event.timestamp)}</time></div><p className="mt-1 text-sm leading-5 text-[#64748B]">{event.description}</p></div></li>)}</ol>{!returnRequest.history?.length && <p className="text-sm text-[#64748B]">No event history is available for this request.</p>}</DetailCard>

        <Card className="!border-[#E2E8F0]"><div className="flex flex-wrap gap-2">
          {returnRequest.status === "Requested" && <><Button type="primary" onClick={() => beginAction("approve")}>Approve return</Button><Button danger onClick={() => beginAction("reject")}>Reject return</Button></>}
          {returnRequest.status === "Approved" && <Button type="primary" icon={<PackageCheck size={14} />} onClick={() => beginAction("received")}>Mark product received</Button>}
          {returnRequest.status === "ProductReceived" && <><Button type="primary" onClick={() => beginAction("inspect_pass")}>Pass inspection</Button><Button danger onClick={() => beginAction("inspect_fail")}>Fail inspection</Button></>}
          {returnRequest.status === "InspectionPassed" && returnRequest.restockEligible && !returnRequest.stockRestoredAt && <Button onClick={() => beginAction("restore")}>Restore resale stock</Button>}
          {returnRequest.status === "InspectionPassed" && <Button type="primary" icon={<RotateCcw size={14} />} onClick={() => beginAction("refund")}>Process refund · {money(returnRequest.refundAmount)}</Button>}
          {returnRequest.status === "RefundProcessing" && <><Tag color="purple" className="!px-3 !py-1">Waiting for refund confirmation</Tag>{returnRequest.refundMethod === "Razorpay" && <Button loading={syncingRefund} onClick={syncRefund}>Check Razorpay status</Button>}</>}
          {returnRequest.status === "InspectionFailed" && <Tag color="red" className="!px-3 !py-1">Inspection failed · reason recorded</Tag>}
          {returnRequest.status === "Refunded" && <Tag color="green" className="!px-3 !py-1">Refund completed</Tag>}
          {returnRequest.status === "Rejected" && <Tag color="red" className="!px-3 !py-1">Request rejected</Tag>}
          {returnRequest.status === "InspectionPassed" && !returnRequest.restockEligible && <span className="self-center text-xs text-[#64748B]">Inspection passed; item is not eligible for resale. Refund remains available.</span>}
          {returnRequest.stockRestoredAt && <Tag color="green" className="!px-3 !py-1">Stock restored {dateTime(returnRequest.stockRestoredAt)}</Tag>}
        </div></Card>
      </>}

      <Modal rootClassName="elz-admin-modal" open={Boolean(action)} title={{ approve: "Approve return", reject: "Reject return", received: "Record returned parcel", inspect_pass: "Pass inspection", inspect_fail: "Fail inspection", refund: "Process return refund" }[action] || "Update return"} onCancel={() => !busy && setAction("")} onOk={() => performAction()} confirmLoading={busy} okText={{ approve: "Approve", reject: "Reject request", received: "Mark received", inspect_pass: "Pass inspection", inspect_fail: "Record failure", refund: returnRequest?.refundMethod === "Manual" ? "Confirm manual refund" : "Submit Razorpay refund" }[action] || "Confirm"} okButtonProps={{ danger: action === "reject" || action === "inspect_fail", disabled: action === "refund" && returnRequest?.refundMethod === "Manual" && !manualConfirmed }}>
        {action === "approve" && <div className="space-y-2"><p className="text-sm text-[#64748B]">These instructions will be sent to the customer and shown in return tracking.</p><TextArea rows={4} maxLength={1000} value={instructions} onChange={(event) => setInstructions(event.target.value)} placeholder="Return address, packing and shipping instructions" /></div>}
        {(action === "reject" || action === "inspect_fail") && <div className="space-y-2"><p className="text-sm text-[#64748B]">{action === "reject" ? "A reason is required and will be included in the customer update." : "Describe why the returned product failed inspection. The reason will be sent to the customer."}</p><TextArea rows={4} maxLength={1000} value={adminNote} onChange={(event) => setAdminNote(event.target.value)} placeholder={action === "reject" ? "Rejection reason" : "Inspection failure reason"} /></div>}
        {action === "received" && <div className="space-y-2"><p className="text-sm text-[#64748B]">Record any visible parcel condition or receipt details. This does not restore inventory.</p><TextArea rows={3} maxLength={500} value={parcelNote} onChange={(event) => setParcelNote(event.target.value)} placeholder="Optional parcel receipt note" /></div>}
        {action === "inspect_pass" && <div className="space-y-3"><p className="text-sm leading-6 text-[#64748B]">Passing inspection makes the return eligible for refund. Stock is restored only if you mark the item resale-ready.</p><Checkbox checked={restockEligible} onChange={(event) => setRestockEligible(event.target.checked)}>Product is in resale-ready condition; restore stock</Checkbox></div>}
        {action === "refund" && <div className="space-y-3"><div className="rounded-xl bg-[#F8FAFC] p-3"><p className="text-xs text-[#64748B]">Backend-calculated return refund</p><p className="mt-1 text-xl font-extrabold text-[#0755E9]">{money(returnRequest?.refundAmount)}</p><p className="mt-1 text-xs text-[#64748B]">{returnRequest?.refundMethod === "Manual" ? "Manual COD refund" : "Razorpay refund"} · Attempt history is idempotent.</p></div>{returnRequest?.refundMethod === "Manual" && <Checkbox checked={manualConfirmed} onChange={(event) => setManualConfirmed(event.target.checked)}>I confirm the manual refund was actually transferred to the customer.</Checkbox>}<Input value={adminNote} onChange={(event) => setAdminNote(event.target.value)} maxLength={500} placeholder="Optional refund note" /></div>}
      </Modal>
    </div>
  );
}
