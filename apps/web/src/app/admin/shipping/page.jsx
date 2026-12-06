"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Alert,
  App as AntdApp,
  Button,
  Card,
  Drawer,
  Input,
  Pagination,
  Select,
  Space,
  Table,
  Tag,
} from "antd";
import { Eye, RefreshCw, Search, Truck } from "lucide-react";

import AdminPageHeader from "@/components/admin/layout/AdminPageHeader";
import { AdminEmptyState, AdminErrorState } from "@/components/admin/ui/AdminStateViews";
import adminOrderService from "@/services/adminOrderService";
import { formatDateShort } from "@/components/orders/orderTimelineUtils";
import {
  getNextShipmentStatuses,
  getValidAwb,
} from "@/components/orders/shipmentTrackingUtils";

const SHIPMENT_COLORS = {
  PENDING: "gold",
  NEW: "blue",
  "PICKUP SCHEDULED": "cyan",
  "PICKED UP": "geekblue",
  "IN TRANSIT": "purple",
  "OUT FOR DELIVERY": "orange",
  DELIVERED: "green",
};

export default function AdminShippingPage() {
  const { notification } = AntdApp.useApp();

  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({
    totalOrders: 0,
    currentPage: 1,
    limit: 10,
  });
  const [filters, setFilters] = useState({
    status: "all",
    search: "",
    page: 1,
    limit: 10,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [drawerOrder, setDrawerOrder] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formState, setFormState] = useState({
    shiprocketOrderId: "",
    shipmentId: "",
    courierName: "",
    awbCode: "",
    adminNotes: "",
    trackingUrl: "",
    estimatedDeliveryDate: "",
    shippedAt: "",
    status: "",
    description: "",
    location: "",
  });

  const loadShipments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = {
        page: filters.page,
        limit: filters.limit,
        sort: "newest",
      };
      if (filters.status !== "all") params.status = filters.status;
      if (filters.search.trim()) params.search = filters.search.trim();

      const res = await adminOrderService.getOrders(params);
      setOrders(res.data?.orders || []);
      setPagination(
        res.data?.pagination || { totalOrders: 0, currentPage: 1, limit: 10 },
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load shipment queue.");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadShipments();
    });
    return () => {
      active = false;
    };
  }, [loadShipments]);

  const openUpdateDrawer = (order) => {
    const s = order.shipment || {};
    const estimatedDate = s.estimatedDeliveryDate
      ? new Date(s.estimatedDeliveryDate)
      : null;
    const shippingDate = s.shippedAt ? new Date(s.shippedAt) : null;

    setDrawerOrder(order);
    setFormState({
      shiprocketOrderId: s.shiprocketOrderId || "",
      shipmentId: s.shipmentId || "",
      courierName: s.courierName || "",
      awbCode: s.awbCode || "",
      adminNotes: s.adminNotes || "",
      trackingUrl: s.trackingUrl || "",
      estimatedDeliveryDate:
        estimatedDate && !Number.isNaN(estimatedDate.getTime())
          ? estimatedDate.toISOString().slice(0, 10)
          : "",
      shippedAt:
        shippingDate && !Number.isNaN(shippingDate.getTime())
          ? shippingDate.toISOString().slice(0, 10)
          : "",
      status: "",
      description: "",
      location: s.lastLocation || "",
    });
  };

  const handleSaveTracking = async (event) => {
    event.preventDefault();
    if (!drawerOrder?._id || saving) return;

    try {
      setSaving(true);
      if (
        (formState.estimatedDeliveryDate &&
          Number.isNaN(
            new Date(`${formState.estimatedDeliveryDate}T00:00:00.000Z`).getTime(),
          )) ||
        (formState.shippedAt &&
          Number.isNaN(new Date(`${formState.shippedAt}T00:00:00.000Z`).getTime()))
      ) {
        throw new Error("Enter valid shipping and estimated delivery dates.");
      }
      const existing = drawerOrder.shipment || {};
      const payload = {};

      const awbInput = formState.awbCode.trim();
      if (awbInput && !getValidAwb(awbInput)) {
        throw new Error("Enter a valid AWB using letters, numbers, or hyphens.");
      }
      if (formState.trackingUrl.trim()) {
        try {
          const trackingUrl = new URL(formState.trackingUrl.trim());
          if (!["http:", "https:"].includes(trackingUrl.protocol)) {
            throw new Error();
          }
        } catch {
          throw new Error("Enter a valid HTTP or HTTPS tracking URL.");
        }
      }

      [
        "shiprocketOrderId",
        "shipmentId",
        "courierName",
        "awbCode",
        "trackingUrl",
        "location",
        "adminNotes",
      ].forEach((field) => {
        const value = String(formState[field] ?? "").trim();
        if (value) {
          payload[field] = value;
        } else if (existing[field]) {
          payload[field] = null;
        }
      });

      if (formState.estimatedDeliveryDate) {
        payload.estimatedDeliveryDate = new Date(
          `${formState.estimatedDeliveryDate}T00:00:00.000Z`,
        ).toISOString();
      } else if (existing.estimatedDeliveryDate) {
        payload.estimatedDeliveryDate = null;
      }

      if (formState.shippedAt) {
        payload.shippedAt = new Date(
          `${formState.shippedAt}T00:00:00.000Z`,
        ).toISOString();
      } else if (existing.shippedAt) {
        payload.shippedAt = null;
      }

      if (formState.status) {
        if (
          ["PICKED UP", "IN TRANSIT", "OUT FOR DELIVERY", "DELIVERED"].includes(
            formState.status,
          ) &&
          (!awbInput || !formState.courierName.trim())
        ) {
          throw new Error("Enter the courier name and AWB before recording courier progress.");
        }
        payload.status = formState.status;
        if (formState.description.trim()) {
          payload.description = formState.description.trim();
        }
      }
      if (Object.keys(payload).length === 0) {
        throw new Error("Enter shipping details or select a manual status update.");
      }

      await adminOrderService.updateShipmentTracking(drawerOrder._id, payload);
      notification.success({
        message: "Shipment Updated",
        description: `Shipping details saved for ${drawerOrder.orderNumber}.`,
      });
      setDrawerOrder(null);
      await loadShipments();
    } catch (err) {
      notification.error({
        message: "Update Failed",
        description:
          err.response?.data?.message || "Unable to update shipment tracking.",
      });
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      title: "Order #",
      dataIndex: "orderNumber",
      key: "orderNumber",
      render: (num, record) => (
        <Link
          href={`/admin/orders/${record._id}`}
          className="font-bold text-[#0755E9] hover:underline"
        >
          {num}
        </Link>
      ),
    },
    {
      title: "Order Status",
      dataIndex: "orderStatus",
      key: "orderStatus",
      render: (status) => <Tag>{status}</Tag>,
    },
    {
      title: "Courier & Tracking Number",
      key: "courier",
      render: (_, r) => {
        const awb = getValidAwb(r.shipment?.awbCode);
        return (
          <div>
            <p className="font-semibold text-[#101828]">
              {r.shipment?.courierName || "Unassigned"}
            </p>
            <p className="font-mono text-xs text-[#64748B]">
              AWB: {awb || "—"}
            </p>
          </div>
        );
      },
    },
    {
      title: "Shipment Stage",
      key: "shipmentStage",
      render: (_, r) => {
        const st = String(r.shipment?.currentStatus || "PENDING").toUpperCase();
        return (
          <div className="space-y-1">
            <Tag color={SHIPMENT_COLORS[st] || "default"}>{st}</Tag>
            {r.shipment?.estimatedDeliveryDate && (
              <p className="text-[11px] text-[#64748B]">
                ETA: {formatDateShort(r.shipment.estimatedDeliveryDate)}
              </p>
            )}
          </div>
        );
      },
    },
    {
      title: "Destination",
      key: "dest",
      render: (_, r) => (
        <span className="text-xs text-[#64748B]">
          {[r.shippingAddress?.city, r.shippingAddress?.state]
            .filter(Boolean)
            .join(", ") || "—"}
        </span>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, record) => {
        const isUnpaidOnline =
          record.paymentMethod === "Online" && record.paymentStatus !== "Paid";
        const canUpdateShipment =
          ["Confirmed", "Processing", "Packed", "Ready to Ship", "Shipped"].includes(record.orderStatus) &&
          !isUnpaidOnline;

        return (
          <Space size="small">
            {canUpdateShipment ? (
              <Button
                size="small"
                type="primary"
                icon={<Truck size={13} />}
                onClick={() => openUpdateDrawer(record)}
              >
                Update
              </Button>
            ) : (
              <Tag color={record.orderStatus === "Pending" ? "gold" : "default"}>
                {record.orderStatus === "Pending"
                  ? "Confirm First"
                  : isUnpaidOnline
                    ? "Unpaid"
                    : record.orderStatus}
              </Tag>
            )}
            <Link href={`/admin/orders/${record._id}`}>
              <Button size="small" icon={<Eye size={13} />}>
                Order
              </Button>
            </Link>
          </Space>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Shipping & Tracking"
        subtitle="Enter courier details and record shipping status changes manually."
        badge={`${pagination.totalOrders || 0} Shipments`}
        extra={
          <Button
            icon={
              <RefreshCw
                size={15}
                className={loading ? "animate-spin" : ""}
              />
            }
            onClick={loadShipments}
          >
            Refresh
          </Button>
        }
      />

      <Card className="!border-[#E2E8F0]">
        <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="md:col-span-2">
            <Input
              allowClear
              value={filters.search}
              onChange={(e) =>
                setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))
              }
              prefix={<Search size={15} className="text-[#94A3B8]" />}
              placeholder="Search order #, customer, SKU..."
            />
          </div>
          <Select
            value={filters.status}
            onChange={(status) =>
              setFilters((p) => ({ ...p, status, page: 1 }))
            }
            options={[
              { value: "all", label: "All Fulfillment Stages" },
              { value: "Pending", label: "Pending Confirmation" },
              { value: "Confirmed", label: "Confirmed" },
              { value: "Processing", label: "Processing" },
              { value: "Packed", label: "Packed" },
              { value: "Ready to Ship", label: "Ready to Ship" },
              { value: "Shipped", label: "Shipped" },
              { value: "Delivered", label: "Delivered" },
            ]}
          />
        </div>

        {error && (
          <div className="mb-4">
            <AdminErrorState
              title="Unable to load shipments"
              description={error}
              onRetry={loadShipments}
              retrying={loading}
            />
          </div>
        )}

        <Table
          rowKey="_id"
          columns={columns}
          dataSource={orders}
          loading={loading}
          pagination={false}
          scroll={{ x: 880 }}
          locale={{
            emptyText: (
              <AdminEmptyState
                title="No shipments found"
                description="Try clearing your search or fulfillment stage filter."
              />
            ),
          }}
        />

        <div className="mt-4 flex flex-col items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4 sm:flex-row">
          <p className="text-xs text-[#64748B]">
            Showing {orders.length} of {pagination.totalOrders || 0} shipments
          </p>
          <Pagination
            current={pagination.currentPage || filters.page}
            total={pagination.totalOrders || 0}
            pageSize={filters.limit}
            onChange={(page, limit) => setFilters((p) => ({ ...p, page, limit }))}
          />
        </div>
      </Card>

      <Drawer
        rootClassName="elz-admin-drawer-root"
        title={
          drawerOrder
            ? `Update Shipment · ${drawerOrder.orderNumber}`
            : "Update Shipment"
        }
        open={Boolean(drawerOrder)}
        onClose={() => !saving && setDrawerOrder(null)}
        styles={{ wrapper: { width: "min(480px, 100vw)" } }}
      >
        {drawerOrder && (
          <form onSubmit={handleSaveTracking} className="space-y-4">
            <div className="rounded-xl border border-[#0755E9]/15 bg-[#EFF6FF] p-3 text-xs leading-5 text-[#082B70]">
              <span className="font-bold">Shipping provider: Shiprocket.</span>{" "}
              Book the shipment manually in the Shiprocket dashboard, then enter its details here.
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#64748B]">
                  Shiprocket Order ID
                </label>
                <Input
                  value={formState.shiprocketOrderId}
                  maxLength={100}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, shiprocketOrderId: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#64748B]">
                  Shipment ID
                </label>
                <Input
                  value={formState.shipmentId}
                  maxLength={100}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, shipmentId: e.target.value }))
                  }
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-[#64748B]">
                Courier Name
              </label>
              <Input
                value={formState.courierName}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, courierName: e.target.value }))
                }
                placeholder="e.g. BlueDart / Delhivery"
              />
            </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#64748B]">
                    AWB Code
                  </label>
                  <Input
                    value={formState.awbCode}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, awbCode: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#64748B]">
                    Estimated Delivery
                  </label>
                  <Input
                    type="date"
                    value={formState.estimatedDeliveryDate}
                    onChange={(e) =>
                      setFormState((p) => ({
                        ...p,
                        estimatedDeliveryDate: e.target.value,
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#64748B]">
                    Shipping Date
                  </label>
                  <Input
                    type="date"
                    value={formState.shippedAt}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, shippedAt: e.target.value }))
                    }
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#64748B]">
                  Tracking URL
                </label>
                <Input
                  value={formState.trackingUrl}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, trackingUrl: e.target.value }))
                  }
                  placeholder="Paste a courier tracking page URL"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#64748B]">
                  Manual Shipping Status (Optional)
                </label>
                <Select
                  className="w-full"
                  value={formState.status}
                  onChange={(status) => setFormState((p) => ({ ...p, status }))}
                  options={[
                    { value: "", label: "Save details only" },
                    ...getNextShipmentStatuses(
                      drawerOrder?.shipment?.currentStatus,
                    ).filter(
                      ({ value }) =>
                        ["Ready to Ship", "Shipped"].includes(
                          drawerOrder?.orderStatus,
                        ) ||
                        ![
                          "PICKED UP",
                          "IN TRANSIT",
                          "OUT FOR DELIVERY",
                          "DELIVERED",
                        ].includes(value),
                    ),
                  ]}
                />
              </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-[#64748B]">
                Current Location
              </label>
              <Input
                value={formState.location}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, location: e.target.value }))
                }
                placeholder="City or hub"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-[#64748B]">
                  Admin Notes
              </label>
              <Input.TextArea
                  rows={3}
                  maxLength={1000}
                  value={formState.adminNotes}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, adminNotes: e.target.value }))
                  }
                  placeholder="Internal note for your team"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#64748B]">
                  Status Description
                </label>
                <Input.TextArea
                  rows={2}
                  maxLength={500}
                  value={formState.description}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Describe this manual status update for the customer"
              />
            </div>

            <Button type="primary" htmlType="submit" loading={saving} block>
              Save Tracking Update
            </Button>
          </form>
        )}
      </Drawer>
    </div>
  );
}

