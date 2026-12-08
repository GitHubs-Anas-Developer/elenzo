"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Input,
  Pagination,
  Statistic,
  Table,
  Tag,
} from "antd";
import { Mail, RefreshCw, Search, UserCheck, UserMinus } from "lucide-react";

import AdminPageHeader from "@/components/admin/layout/AdminPageHeader";
import AdminStatCard from "@/components/admin/ui/AdminStatCard";
import { AdminEmptyState, AdminErrorState } from "@/components/admin/ui/AdminStateViews";
import newsletterService from "@/services/newsletterService";

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

export default function AdminNewsletterPage() {
  const [subscribers, setSubscribers] = useState([]);
  const [stats, setStats] = useState({ totalSubscribers: 0, unsubscribedCount: 0 });
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10 });
  const [filters, setFilters] = useState({ page: 1, limit: 10, search: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadNewsletter = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [subRes, statRes] = await Promise.all([
        newsletterService.getSubscribers({
          page: filters.page,
          limit: filters.limit,
          search: filters.search.trim(),
        }),
        newsletterService.getStats(),
      ]);

      setSubscribers(subRes.data?.subscribers || []);
      setPagination(subRes.data?.pagination || { total: 0, page: 1, limit: 10 });
      setStats(statRes.data || { totalSubscribers: 0, unsubscribedCount: 0 });
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load newsletter subscribers.",
      );
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadNewsletter();
    });
    return () => {
      active = false;
    };
  }, [loadNewsletter]);

  const columns = [
    {
      title: "Subscriber Email",
      dataIndex: "email",
      render: (email) => (
        <span className="font-semibold text-[#101828]">{email}</span>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (st) => (
        <Tag color={st === "subscribed" ? "green" : "default"}>
          {st || "subscribed"}
        </Tag>
      ),
    },
    {
      title: "Subscribed On",
      dataIndex: "subscribedAt",
      render: (d, r) => (
        <span className="text-xs text-[#64748B]">
          {formatDate(d || r.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Newsletter Subscribers"
        subtitle="Track ELENZO email newsletter growth and active subscriber list."
        badge={`${stats.totalSubscribers || 0} Active`}
        extra={
          <Button
            icon={
              <RefreshCw
                size={15}
                className={loading ? "animate-spin" : ""}
              />
            }
            onClick={loadNewsletter}
          >
            Refresh
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <AdminStatCard
          title="Active Subscribers"
          value={(stats.totalSubscribers || 0).toLocaleString("en-IN")}
          subtitle="Opted-in email contacts"
          icon={UserCheck}
          tone="emerald"
          loading={loading}
        />
        <AdminStatCard
          title="Unsubscribed"
          value={(stats.unsubscribedCount || 0).toLocaleString("en-IN")}
          subtitle="Opted-out contacts"
          icon={UserMinus}
          tone="slate"
          loading={loading}
        />
        <AdminStatCard
          title="Filtered List"
          value={(pagination.total || 0).toLocaleString("en-IN")}
          subtitle="Matching current search"
          icon={Mail}
          tone="primary"
          loading={loading}
        />
      </div>

      <Card className="!border-[#E2E8F0]">
        <div className="mb-4 max-w-md">
          <Input
            allowClear
            value={filters.search}
            onChange={(e) =>
              setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))
            }
            prefix={<Search size={15} className="text-[#94A3B8]" />}
            placeholder="Search subscriber email..."
          />
        </div>

        {error && (
          <div className="mb-4">
            <AdminErrorState
              title="Unable to load subscribers"
              description={error}
              onRetry={loadNewsletter}
              retrying={loading}
            />
          </div>
        )}

        <Table
          rowKey="_id"
          columns={columns}
          dataSource={subscribers}
          loading={loading}
          pagination={false}
          scroll={{ x: 580 }}
          locale={{
            emptyText: (
              <AdminEmptyState
                title="No subscribers found"
                description="Try clearing your search query."
              />
            ),
          }}
        />

        <div className="mt-4 flex flex-col items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4 sm:flex-row">
          <p className="text-xs text-[#64748B]">
            Showing {subscribers.length} of {pagination.total || 0} subscribers
          </p>
          <Pagination
            current={pagination.page || filters.page}
            total={pagination.total || 0}
            pageSize={filters.limit}
            onChange={(page, limit) => setFilters((p) => ({ ...p, page, limit }))}
          />
        </div>
      </Card>
    </div>
  );
}

