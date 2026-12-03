"use client";
import DynamicImage from "@/components/common/DynamicImage";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { App as AntdApp, Button, Card, DatePicker, Input, Pagination, Select, Statistic, Table, Tag } from "antd";
import { ArrowUpDown, CalendarDays, Eye, RefreshCw, RotateCcw, Search } from "lucide-react";

import AdminPageHeader from "@/components/admin/layout/AdminPageHeader";
import adminReturnService from "@/services/adminReturnService";

const STATUS_OPTIONS = [
  ["all", "All return statuses"],
  ["Requested", "Pending review"],
  ["Approved", "Awaiting product"],
  ["Rejected", "Rejected"],
  ["ProductReceived", "Product received / inspection pending"],
  ["InspectionPassed", "Inspection passed"],
  ["InspectionFailed", "Inspection failed"],
  ["RefundProcessing", "Refund processing"],
  ["Refunded", "Refunded"],
];

const STATUS_COLORS = {
  Requested: "gold",
  Approved: "blue",
  Rejected: "red",
  ProductReceived: "cyan",
  InspectionPassed: "geekblue",
  InspectionFailed: "volcano",
  RefundProcessing: "purple",
  Refunded: "green",
};

const money = (amount) => `₹${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const dateLabel = (date) => date ? new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

export default function AdminReturnsPage() {
  const { notification } = AntdApp.useApp();
  const [rows, setRows] = useState([]);
  const [statusCounts, setStatusCounts] = useState({});
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({ page: 1, limit: 10, status: "all", search: "", sort: "newest", fromDate: "", toDate: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReturns = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await adminReturnService.getReturns({
        ...filters,
        search: filters.search.trim() || undefined,
        fromDate: filters.fromDate || undefined,
        toDate: filters.toDate || undefined,
      });
      const data = response?.data || {};
      setRows(data.returns || []);
      setStatusCounts(data.statusCounts || {});
      setPagination(data.pagination || { page: 1, limit: filters.limit, total: 0, totalPages: 0 });
    } catch (err) {
      const message = err?.response?.data?.message || "Unable to load return requests.";
      setError(message);
      notification.error({ message: "Returns unavailable", description: message });
    } finally {
      setLoading(false);
    }
  }, [filters, notification]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadReturns();
    });
    return () => { active = false; };
  }, [loadReturns]);

  const totalRequestCount = Object.values(statusCounts).reduce(
    (total, count) => total + Number(count || 0),
    0,
  );

  const statCards = [
    ["Total requests", totalRequestCount],
    ["Pending review", statusCounts.Requested || 0],
    ["Approved", statusCounts.Approved || 0],
    ["Rejected", statusCounts.Rejected || 0],
    ["Awaiting product", statusCounts.Approved || 0],
    ["Product received", statusCounts.ProductReceived || 0],
    ["Inspection pending", statusCounts.ProductReceived || 0],
    ["Refund processing", statusCounts.RefundProcessing || 0],
    ["Refunded", statusCounts.Refunded || 0],
  ];

  const columns = [
    {
      title: "Return request",
      dataIndex: "returnNumber",
      key: "returnNumber",
      width: 175,
      render: (value, record) => <Link className="font-bold text-[#0755E9] hover:underline" href={`/admin/returns/${record._id}`}>{value}</Link>,
    },
    {
      title: "Order / Customer",
      key: "orderCustomer",
      width: 220,
      render: (_, record) => <div><p className="font-semibold text-[#101828]">{record.order?.orderNumber || "Order unavailable"}</p><p className="mt-0.5 text-xs text-[#64748B]">{record.user?.name || record.user?.email || "Customer"}</p></div>,
    },
    {
      title: "Product",
      key: "product",
      width: 250,
      render: (_, record) => <div className="flex min-w-0 items-center gap-2.5">{record.items?.[0]?.thumbnail ? <DynamicImage src={record.items[0].thumbnail} alt="" className="h-10 w-10 rounded-lg border border-[#E2E8F0] bg-white object-contain p-1" /> : <div className="h-10 w-10 rounded-lg bg-[#F1F5F9]" />}<div className="min-w-0"><p className="truncate font-semibold text-[#101828]">{record.items?.[0]?.productName || "Product"}{record.items?.length > 1 ? ` +${record.items.length - 1} more` : ""}</p><p className="text-xs text-[#64748B]">{record.items?.[0]?.sku || "—"} · Qty {record.items?.reduce((sum, item) => sum + Number(item.returnQuantity || 0), 0) || 0}</p></div></div>,
    },
    { title: "Refund", dataIndex: "refundAmount", key: "refundAmount", width: 130, render: (amount) => <span className="font-bold tabular-nums text-[#101828]">{money(amount)}</span> },
    { title: "Status", dataIndex: "status", key: "status", width: 175, render: (status) => <Tag color={STATUS_COLORS[status] || "default"}>{status?.replace(/([a-z])([A-Z])/g, "$1 $2")}</Tag> },
    { title: "Submitted", dataIndex: "createdAt", key: "createdAt", width: 125, render: dateLabel },
    { title: "", key: "action", width: 92, render: (_, record) => <Link href={`/admin/returns/${record._id}`}><Button size="small" icon={<Eye size={14} />}>Open</Button></Link> },
  ];

  const updateFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value, page: 1 }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Return Management"
        subtitle="Review return requests, track returned parcels, inspect items and settle refunds."
        badge={`${pagination.total || 0} Requests`}
        extra={<Button icon={<RefreshCw size={15} className={loading ? "animate-spin" : ""} />} onClick={loadReturns}>Refresh</Button>}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {statCards.map(([label, value], index) => <Card key={label} size="small" className="!border-[#E2E8F0]"><Statistic title={<span className="text-xs">{label}</span>} value={value} prefix={index === 0 ? <RotateCcw size={15} className="mr-1 text-[#0755E9]" /> : null} /></Card>)}
      </div>

      <Card className="!border-[#E2E8F0]">
        <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(240px,2fr)_minmax(210px,1fr)_minmax(160px,0.8fr)_minmax(150px,0.8fr)_minmax(150px,0.8fr)]">
          <Input allowClear value={filters.search} onChange={(event) => updateFilter("search", event.target.value)} prefix={<Search size={15} className="text-[#94A3B8]" />} placeholder="Search order, customer or product" />
          <Select value={filters.status} onChange={(value) => updateFilter("status", value)} options={STATUS_OPTIONS.map(([value, label]) => ({ value, label }))} />
          <DatePicker placeholder="From date" className="w-full" suffixIcon={<CalendarDays size={14} />} onChange={(date) => updateFilter("fromDate", date ? date.format("YYYY-MM-DD") : "")} />
          <DatePicker placeholder="To date" className="w-full" suffixIcon={<CalendarDays size={14} />} onChange={(date) => updateFilter("toDate", date ? date.format("YYYY-MM-DD") : "")} />
          <Select value={filters.sort} onChange={(value) => updateFilter("sort", value)} suffixIcon={<ArrowUpDown size={14} />} options={[{ value: "newest", label: "Newest first" }, { value: "oldest", label: "Oldest first" }]} />
        </div>

        {error && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <Table rowKey="_id" columns={columns} dataSource={rows} loading={loading} pagination={false} scroll={{ x: 1120 }} locale={{ emptyText: <div className="py-8 text-sm text-[#64748B]">{filters.search || filters.status !== "all" ? "No return requests match these filters." : "No return requests yet."}</div> }} />
        <div className="mt-4 flex flex-col gap-2 text-xs text-[#64748B] sm:flex-row sm:items-center sm:justify-between">
          <span>{pagination.total || 0} requests · Page {pagination.page || filters.page} of {pagination.totalPages || 1}</span>
          <Pagination current={pagination.page || filters.page} total={pagination.total || 0} pageSize={filters.limit} showSizeChanger onChange={(page, limit) => setFilters((current) => ({ ...current, page, limit }))} />
        </div>
      </Card>
    </div>
  );
}
