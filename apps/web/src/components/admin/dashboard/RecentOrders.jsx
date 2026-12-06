"use client";

import Link from "next/link";
import { Button, Card, Table } from "antd";
import { ArrowRight } from "lucide-react";
import AdminStatusTag from "@/components/admin/ui/AdminStatusTag";
import {
  formatAdminCurrency,
  formatAdminDate,
} from "@/components/admin/ui/adminTokens";

export default function RecentOrders({ orders = [], loading = false }) {
  const columns = [
    {
      title: "Order #",
      dataIndex: "orderNumber",
      key: "orderNumber",
      render: (val, record) => (
        <Link
          href={`/admin/orders/${record._id}`}
          className="font-bold text-[#0755E9] hover:text-[#082B70] hover:underline"
        >
          {val}
        </Link>
      ),
    },
    {
      title: "Customer",
      key: "customer",
      render: (_, record) => (
        <div className="min-w-0">
          <p className="truncate font-semibold text-[#101828]">
            {record.user?.name || "Customer"}
          </p>
          <p className="truncate text-xs text-[#64748B]">
            {record.user?.email || "—"}
          </p>
        </div>
      ),
    },
    {
      title: "Amount",
      dataIndex: "totalAmount",
      key: "totalAmount",
      render: (amt) => (
        <span className="font-bold tabular-nums text-[#101828]">
          {formatAdminCurrency(amt)}
        </span>
      ),
    },
    {
      title: "Payment",
      key: "payment",
      render: (_, record) => (
        <div className="flex flex-col items-start gap-1">
          <AdminStatusTag type="payment" value={record.paymentStatus || "Pending"} />
          <span className="text-[11px] text-[#64748B]">
            {record.paymentMethod}
          </span>
        </div>
      ),
    },
    {
      title: "Status",
      dataIndex: "orderStatus",
      key: "orderStatus",
      render: (status) => (
        <AdminStatusTag type="order" value={status || "Pending"} />
      ),
    },
    {
      title: "Date",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date) => (
        <span className="text-xs text-[#64748B]">{formatAdminDate(date)}</span>
      ),
    },
  ];

  return (
    <Card
      className="!border-[#E2E8F0]"
      title={
        <div>
          <h3 className="!m-0 text-base font-bold text-[#101828]">
            Recent Orders
          </h3>
          <p className="mt-0.5 text-xs font-normal text-[#64748B]">
            Latest incoming customer orders across ELENZO
          </p>
        </div>
      }
      extra={
        <Link href="/admin/orders">
          <Button type="link" className="!px-0 !text-xs !font-bold">
            View All Orders
            <ArrowRight size={14} className="ml-1 inline" />
          </Button>
        </Link>
      }
      styles={{ body: { padding: 0 } }}
    >
      <Table
        rowKey="_id"
        columns={columns}
        dataSource={orders}
        loading={loading}
        pagination={false}
        scroll={{ x: 740 }}
        locale={{ emptyText: "No recent orders recorded yet" }}
      />
    </Card>
  );
}
