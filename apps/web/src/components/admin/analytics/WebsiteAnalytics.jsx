"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Avatar,
  Button,
  Card,
  DatePicker,
  Empty,
  Segmented,
  Select,
  Spin,
  Table,
  Tag,
} from "antd";
import { RefreshCw } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Pie,
  PieChart,
  Cell,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import dayjs from "dayjs";

import axiosInstance from "@/lib/axios";

/* =========================================
   CONSTANTS
========================================= */

const CHART_COLORS = [
  "#0755E9",
  "#60A5FA",
  "#082B70",
  "#93C5FD",
  "#64748B",
];

const ANALYTICS_PERIOD_OPTIONS = [
  { label: "Today", value: "today" },
  { label: "Yesterday", value: "yesterday" },
  { label: "7 Days", value: "7d" },
  { label: "30 Days", value: "30d" },
  { label: "90 Days", value: "90d" },
  { label: "Custom", value: "custom" },
];

const formatNumber = (value) =>
  Number(value || 0).toLocaleString("en-IN");

const formatDuration = (value = 0) => {
  const seconds = Math.max(0, Math.round(Number(value) || 0));
  return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
};

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);

const localDayStart = (date) => {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
};

const resolveDateRange = (period, customRange) => {
  const now = new Date();
  const end = new Date(now);
  let start;

  if (period === "today") {
    start = localDayStart(now);
  } else if (period === "yesterday") {
    start = localDayStart(now);
    start.setDate(start.getDate() - 1);
    end.setTime(start.getTime());
    end.setHours(23, 59, 59, 999);
  } else if (
    period === "custom" &&
    customRange?.[0] &&
    customRange?.[1]
  ) {
    start = customRange[0].startOf("day").toDate();
    end.setTime(customRange[1].endOf("day").valueOf());
  } else {
    const days = period === "7d" ? 7 : period === "90d" ? 90 : 30;
    start = localDayStart(now);
    start.setDate(start.getDate() - (days - 1));
  }

  return {
    from: start.toISOString(),
    to: end.toISOString(),
  };
};

/* =========================================
   REUSABLE STAT CARD
========================================= */

const StatCard = ({ title, value, suffix }) => (
  <Card
    className="h-full min-w-0 !rounded-xl !border-[#E2E8F0] shadow-sm transition-shadow duration-200 hover:shadow-md"
    styles={{
      body: {
        minHeight: 112,
        padding: "22px 24px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
      },
    }}
  >
    <p className="mb-2 truncate text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
      {title}
    </p>

    <p className="truncate text-2xl font-extrabold tracking-tight tabular-nums text-[#101828]">
      {value ?? 0}

      {suffix && (
        <span className="ml-1 text-base font-semibold text-[#64748B]">
          {suffix}
        </span>
      )}
    </p>
  </Card>
);

/* =========================================
   REUSABLE CHART CARD
========================================= */

const ChartCard = ({ title, children }) => (
  <Card
    title={title}
    className="h-full min-w-0 !rounded-xl !border-[#E2E8F0] shadow-sm"
    styles={{
      header: {
        minHeight: 60,
        padding: "0 22px",
        fontWeight: 700,
      },
      body: {
        padding: "22px",
        minWidth: 0,
      },
    }}
  >
    <div className="h-[300px] w-full min-w-0">
      {children}
    </div>
  </Card>
);

/* =========================================
   EMPTY CHART
========================================= */

const ChartEmpty = () => (
  <div className="flex h-full items-center justify-center">
    <Empty
      image={Empty.PRESENTED_IMAGE_SIMPLE}
      description="No opted-in analytics data for this period"
    />
  </div>
);

/* =========================================
   TABLE CARD
========================================= */

const TableCard = ({ title, children }) => (
  <Card
    title={title}
    className="h-full min-w-0 !rounded-xl !border-[#E2E8F0] shadow-sm"
    styles={{
      header: {
        minHeight: 60,
        padding: "0 22px",
        fontWeight: 700,
      },
      body: {
        padding: 0,
        minWidth: 0,
      },
    }}
  >
    <div className="w-full min-w-0 overflow-hidden">
      {children}
    </div>
  </Card>
);

/* =========================================
   MAIN COMPONENT
========================================= */

export default function WebsiteAnalytics() {
  const [period, setPeriod] = useState("30d");
  const [customRange, setCustomRange] = useState(null);

  const [report, setReport] = useState(null);
  const [live, setLive] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  /* DATE RANGE */

  const range = useMemo(
    () => resolveDateRange(period, customRange),
    [period, customRange]
  );

  /* =========================================
     LOAD ANALYTICS OVERVIEW
  ========================================= */

  const loadOverview = useCallback(async () => {
    setError("");
    setLoading(true);

    try {
      const response = await axiosInstance.get(
        "/admin/analytics/overview",
        {
          params: range,
        }
      );

      setReport(response.data?.data || null);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to load website analytics."
      );
    } finally {
      setLoading(false);
    }
  }, [range]);

  /* =========================================
     LOAD REALTIME VISITORS
  ========================================= */

  const loadRealtime = useCallback(async () => {
    try {
      const response = await axiosInstance.get(
        "/admin/analytics/realtime"
      );

      setLive(response.data?.data || null);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to load live visitor activity."
      );
    }
  }, []);

  /* =========================================
     EFFECTS
  ========================================= */

  useEffect(() => {
    const timer = window.setTimeout(
      () => void loadOverview(),
      0
    );

    return () => window.clearTimeout(timer);
  }, [loadOverview]);

  useEffect(() => {
    const initialRequest = window.setTimeout(
      () => void loadRealtime(),
      0
    );

    const interval = window.setInterval(
      () => void loadRealtime(),
      30000
    );

    return () => {
      window.clearTimeout(initialRequest);
      window.clearInterval(interval);
    };
  }, [loadRealtime]);

  /* =========================================
     DATA
  ========================================= */

  const totals = report?.totals || {};
  const engagement = report?.engagement || {};
  const charts = report?.charts || {};

  const liveVisitors =
    live?.visitors || report?.liveVisitors || [];

  /* PERIOD CHANGE */

  const handlePeriodChange = (value) => {
    setPeriod(value);

    if (value === "custom" && !customRange) {
      setCustomRange([
        dayjs().subtract(6, "day"),
        dayjs(),
      ]);
    }
  };

  /* =========================================
     TRAFFIC SERIES
  ========================================= */

  const trafficSeries = useMemo(() => {
    const byDate = new Map();

    for (const row of charts.visitorsOverTime || []) {
      byDate.set(row.date, {
        date: row.date,
        visitors: row.visitors,
        orders: 0,
      });
    }

    for (const row of charts.visitorsVsOrders || []) {
      const current = byDate.get(row.date) || {
        date: row.date,
        visitors: 0,
        orders: 0,
      };

      current.orders = row.orders;
      byDate.set(row.date, current);
    }

    return [...byDate.values()].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
  }, [charts.visitorsOverTime, charts.visitorsVsOrders]);

  /* =========================================
     TABLE COLUMNS
  ========================================= */

  const pageColumns = [
    {
      title: "Page URL",
      dataIndex: "path",
      ellipsis: true,
    },
    {
      title: "Page Views",
      dataIndex: "pageViews",
      render: formatNumber,
    },
    {
      title: "Unique Visitors",
      dataIndex: "uniqueVisitors",
      render: formatNumber,
    },
    {
      title: "Average Time",
      dataIndex: "averageTimeSeconds",
      render: (value) =>
        value == null ? "—" : formatDuration(value),
    },
  ];

  const productColumns = [
    {
      title: "Product",
      dataIndex: "name",
      render: (name, product) => (
        <div className="flex min-w-0 items-center gap-3">
          <Avatar
            shape="square"
            size={42}
            src={product.image || undefined}
            className="shrink-0"
          >
            {name?.slice(0, 1)}
          </Avatar>

          <span className="max-w-[220px] truncate font-medium text-[#101828]">
            {name}
          </span>
        </div>
      ),
    },
    {
      title: "Views",
      dataIndex: "views",
      render: formatNumber,
    },
    {
      title: "Add to Cart",
      dataIndex: "addToCart",
      render: formatNumber,
    },
    {
      title: "Purchases",
      dataIndex: "purchases",
      render: formatNumber,
    },
  ];

  const sourceColumns = [
    {
      title: "Source",
      dataIndex: "source",
      render: (value) => (
        <Tag color="blue">{value || "direct"}</Tag>
      ),
    },
    {
      title: "Medium",
      dataIndex: "medium",
      render: (value) => value || "—",
    },
    {
      title: "Campaign",
      dataIndex: "campaign",
      render: (value) => value || "—",
    },
    {
      title: "Referrer Domain",
      dataIndex: "referrerDomain",
      render: (value) => value || "—",
    },
    {
      title: "Visitors",
      dataIndex: "visitors",
      render: formatNumber,
    },
    {
      title: "Sessions",
      dataIndex: "sessions",
      render: formatNumber,
    },
    {
      title: "Attributed Orders",
      dataIndex: "orders",
      render: formatNumber,
    },
  ];

  const liveColumns = [
    {
      title: "Anonymous Visitor",
      dataIndex: "visitorId",
      render: (value) => (
        <span className="font-mono text-xs">
          anon-{String(value || "").slice(-8)}
        </span>
      ),
    },
    {
      title: "Current Page",
      dataIndex: "currentPath",
      ellipsis: true,
    },
    {
      title: "Device",
      dataIndex: "device",
      render: (value) => (
        <Tag>{value || "unknown"}</Tag>
      ),
    },
    {
      title: "Approx. Country",
      dataIndex: "country",
      render: (value) => value || "Unavailable",
    },
    {
      title: "Last Active",
      dataIndex: "lastActiveAt",
      render: (value) =>
        value ? dayjs(value).format("HH:mm:ss") : "—",
    },
  ];

  /* =========================================
     REUSABLE TABLE SETTINGS
  ========================================= */

  const tableSize = "middle";

  /* =========================================
     PAGE UI
  ========================================= */

  return (
    <section className="w-full min-w-0 space-y-6">

      {/* =====================================
          PAGE HEADER
      ===================================== */}

      <div className="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">

        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold tracking-tight text-[#101828]">
            Website Visitor Analytics
          </h2>

          <p className="mt-2 max-w-3xl text-sm leading-6 text-[#64748B]">
            First-party activity from visitors who opted in.
            Active visitors are anonymous browser identifiers;
            live counts show sessions separately. Conversion
            rates require a verified purchase event and may
            undercount orders when consent is declined.
          </p>
        </div>

        {/* FILTERS */}

        <div className="flex w-full min-w-0 flex-wrap items-center gap-3 lg:w-auto lg:justify-end">

          <Segmented
            className="hidden sm:block"
            value={period}
            onChange={handlePeriodChange}
            options={ANALYTICS_PERIOD_OPTIONS}
          />

          <Select
            aria-label="Analytics date range"
            className="w-full sm:hidden"
            value={period}
            onChange={handlePeriodChange}
            options={ANALYTICS_PERIOD_OPTIONS}
          />

          {period === "custom" && (
            <DatePicker.RangePicker
              value={customRange}
              onChange={setCustomRange}
              allowClear
              disabledDate={(date) =>
                date && date.isAfter(dayjs(), "day")
              }
            />
          )}

          <Button
            aria-label="Refresh website analytics"
            className="!h-9 !rounded-lg"
            icon={
              <RefreshCw
                size={14}
                className={loading ? "animate-spin" : ""}
              />
            }
            onClick={() => {
              setLoading(true);
              void loadOverview();
              void loadRealtime();
            }}
          />
        </div>
      </div>

      {/* ERROR */}

      {error && (
        <Alert
          type="error"
          showIcon
          message={error}
          className="!rounded-xl"
        />
      )}

      <Spin spinning={loading}>

        <div className="space-y-6">

          {/* =====================================
              VISITOR OVERVIEW
          ===================================== */}

          <div>
            <div className="mb-4">
              <h3 className="text-base font-bold text-[#101828]">
                Visitor Overview
              </h3>
              <p className="mt-1 text-sm text-[#64748B]">
                Overall website traffic and visitor activity.
              </p>
            </div>

            <div className="grid w-full min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4 xl:gap-6">

              <StatCard
                title="Total Visitors"
                value={formatNumber(totals.totalVisitors)}
              />

              <StatCard
                title="Active Visitors"
                value={formatNumber(
                  live?.activeVisitors ?? totals.activeVisitors
                )}
              />

              <StatCard
                title="Today's Visitors"
                value={formatNumber(totals.todayVisitors)}
              />

              <StatCard
                title="New Visitors"
                value={formatNumber(totals.newVisitors)}
              />

              <StatCard
                title="Returning Visitors"
                value={formatNumber(totals.returningVisitors)}
              />

              <StatCard
                title="Total Page Views"
                value={formatNumber(totals.totalPageViews)}
              />

              <StatCard
                title="Total Sessions"
                value={formatNumber(totals.totalSessions)}
              />

              <StatCard
                title="Avg. Session Duration"
                value={formatDuration(
                  totals.averageSessionDurationSeconds
                )}
              />

            </div>
          </div>

          {/* =====================================
              SALES & ENGAGEMENT
          ===================================== */}

          <div>
            <div className="mb-4">
              <h3 className="text-base font-bold text-[#101828]">
                Sales & Engagement
              </h3>
              <p className="mt-1 text-sm text-[#64748B]">
                Website conversion and purchase performance.
              </p>
            </div>

            <div className="grid w-full min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-5 xl:gap-6">

              <StatCard
                title="Currently Online (Sessions)"
                value={formatNumber(
                  live?.activeSessions ?? totals.activeSessions
                )}
              />

              <StatCard
                title="Orders (paid, net of cancellations)"
                value={formatNumber(engagement.orders)}
              />

              <StatCard
                title="Net Revenue"
                value={formatCurrency(engagement.revenue)}
              />

              <StatCard
                title="Visitor-to-Order Rate"
                value={engagement.visitorToOrderConversionRate || 0}
                suffix="%"
              />

              <StatCard
                title="Purchase Conversion"
                value={engagement.purchaseConversionRate || 0}
                suffix="%"
              />

            </div>
          </div>

          {/* =====================================
              CONVERSION PERFORMANCE
          ===================================== */}

          <div>
            <div className="mb-4">
              <h3 className="text-base font-bold text-[#101828]">
                Conversion Performance
              </h3>
              <p className="mt-1 text-sm text-[#64748B]">
                Product interactions and checkout performance.
              </p>
            </div>

            <div className="grid w-full min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4 xl:gap-6">

              <StatCard
                title="Add-to-Cart Rate"
                value={engagement.addToCartRate || 0}
                suffix="%"
              />

              <StatCard
                title="Checkout Conversion"
                value={engagement.checkoutConversionRate || 0}
                suffix="%"
              />

              <StatCard
                title="Product Views"
                value={formatNumber(engagement.productViews)}
              />

              <StatCard
                title="Bounce Rate"
                value={totals.bounceRate || 0}
                suffix="%"
              />

            </div>
          </div>

          {/* =====================================
              TRAFFIC ANALYTICS
          ===================================== */}

          <div>
            <div className="mb-4">
              <h3 className="text-base font-bold text-[#101828]">
                Traffic Analytics
              </h3>
              <p className="mt-1 text-sm text-[#64748B]">
                Visual insights into traffic, visitors and orders.
              </p>
            </div>

            <div className="grid w-full min-w-0 grid-cols-1 gap-5 xl:grid-cols-2 xl:gap-6">

              {/* VISITORS AND ORDERS */}

              <ChartCard title="Visitors and Orders Over Time">
                {trafficSeries.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trafficSeries}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#E2E8F0"
                      />

                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11 }}
                      />

                      <YAxis allowDecimals={false} />

                      <Tooltip />
                      <Legend />

                      <Line
                        type="monotone"
                        dataKey="visitors"
                        name="Visitors"
                        stroke="#0755E9"
                        strokeWidth={2.5}
                        dot={false}
                      />

                      <Line
                        type="monotone"
                        dataKey="orders"
                        name="Orders"
                        stroke="#082B70"
                        strokeWidth={2.5}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <ChartEmpty />
                )}
              </ChartCard>

              {/* PAGE VIEWS */}

              <ChartCard title="Page Views Over Time">
                {charts.pageViewsOverTime?.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={charts.pageViewsOverTime}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#E2E8F0"
                      />

                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11 }}
                      />

                      <YAxis allowDecimals={false} />

                      <Tooltip />

                      <Area
                        type="monotone"
                        dataKey="pageViews"
                        name="Page Views"
                        stroke="#0755E9"
                        fill="#BFDBFE"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <ChartEmpty />
                )}
              </ChartCard>

              {/* NEW VS RETURNING */}

              <ChartCard title="New vs Returning Visitors">
                {charts.newVsReturning?.some(
                  (item) => item.value > 0
                ) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={charts.newVsReturning}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={55}
                        outerRadius={100}
                        paddingAngle={3}
                      >
                        {charts.newVsReturning.map((item, index) => (
                          <Cell
                            key={item.name}
                            fill={
                              CHART_COLORS[
                                index % CHART_COLORS.length
                              ]
                            }
                          />
                        ))}
                      </Pie>

                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <ChartEmpty />
                )}
              </ChartCard>

              {/* TRAFFIC SOURCES */}

              <ChartCard title="Traffic Sources">
                {charts.trafficSources?.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.trafficSources}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#E2E8F0"
                      />

                      <XAxis
                        dataKey="source"
                        tick={{ fontSize: 11 }}
                      />

                      <YAxis allowDecimals={false} />

                      <Tooltip />
                      <Legend />

                      <Bar
                        dataKey="visitors"
                        name="Visitors"
                        fill="#0755E9"
                        radius={[4, 4, 0, 0]}
                      />

                      <Bar
                        dataKey="orders"
                        name="Orders"
                        fill="#082B70"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <ChartEmpty />
                )}
              </ChartCard>

            </div>
          </div>

          {/* =====================================
              DEVICE & TECHNOLOGY ANALYTICS
          ===================================== */}

          <div>
            <div className="mb-4">
              <h3 className="text-base font-bold text-[#101828]">
                Device & Technology Analytics
              </h3>
              <p className="mt-1 text-sm text-[#64748B]">
                Devices, browsers and operating systems used by visitors.
              </p>
            </div>

            <div className="grid w-full min-w-0 grid-cols-1 gap-5 xl:grid-cols-2 xl:gap-6">

              {/* DEVICES */}

              <ChartCard title="Device Distribution">
                {charts.devices?.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.devices}>
                      <CartesianGrid strokeDasharray="3 3" />

                      <XAxis dataKey="device" />
                      <YAxis allowDecimals={false} />

                      <Tooltip />

                      <Bar
                        dataKey="sessions"
                        name="Sessions"
                        fill="#0755E9"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <ChartEmpty />
                )}
              </ChartCard>

              {/* BROWSERS */}

              <ChartCard title="Browser Categories">
                {charts.browsers?.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.browsers}>
                      <CartesianGrid strokeDasharray="3 3" />

                      <XAxis dataKey="browser" />
                      <YAxis allowDecimals={false} />

                      <Tooltip />

                      <Bar
                        dataKey="sessions"
                        name="Sessions"
                        fill="#0755E9"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <ChartEmpty />
                )}
              </ChartCard>

              {/* OPERATING SYSTEM */}

              <ChartCard title="Operating System Categories">
                {charts.operatingSystems?.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.operatingSystems}>
                      <CartesianGrid strokeDasharray="3 3" />

                      <XAxis dataKey="operatingSystem" />
                      <YAxis allowDecimals={false} />

                      <Tooltip />

                      <Bar
                        dataKey="sessions"
                        name="Sessions"
                        fill="#082B70"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <ChartEmpty />
                )}
              </ChartCard>

            </div>
          </div>

          {/* =====================================
              WEBSITE PERFORMANCE TABLES
          ===================================== */}

          <div>
            <div className="mb-4">
              <h3 className="text-base font-bold text-[#101828]">
                Website Performance Details
              </h3>
              <p className="mt-1 text-sm text-[#64748B]">
                Detailed page, product and traffic performance.
              </p>
            </div>

            <div className="grid w-full min-w-0 grid-cols-1 gap-5 xl:grid-cols-2 xl:gap-6">

              {/* TOP PAGES */}

              <TableCard title="Top Pages">
                <Table
                  rowKey="path"
                  size={tableSize}
                  pagination={false}
                  scroll={{ x: 620 }}
                  columns={pageColumns}
                  dataSource={report?.topPages || []}
                />
              </TableCard>

              {/* TOP PRODUCTS */}

              <TableCard title="Top Products">
                <Table
                  rowKey="productId"
                  size={tableSize}
                  pagination={false}
                  scroll={{ x: 620 }}
                  columns={productColumns}
                  dataSource={report?.topProducts || []}
                />
              </TableCard>

              {/* TRAFFIC SOURCES */}

              <TableCard title="Traffic Sources and Attributed Orders">
                <Table
                  rowKey={(row) =>
                    `${row.source}-${row.medium}-${row.campaign}-${row.referrerDomain}`
                  }
                  size={tableSize}
                  pagination={false}
                  scroll={{ x: 760 }}
                  columns={sourceColumns}
                  dataSource={charts.trafficSources || []}
                />
              </TableCard>

              {/* LANDING PAGES */}

              <TableCard title="Landing Pages">
                <Table
                  rowKey="path"
                  size={tableSize}
                  pagination={false}
                  scroll={{ x: 480 }}
                  columns={[
                    {
                      title: "Landing Page",
                      dataIndex: "path",
                      ellipsis: true,
                    },
                    {
                      title: "Sessions",
                      dataIndex: "sessions",
                      render: formatNumber,
                    },
                    {
                      title: "Visitors",
                      dataIndex: "visitors",
                      render: formatNumber,
                    },
                  ]}
                  dataSource={report?.landingPages || []}
                />
              </TableCard>

              {/* EXIT PAGES */}

              <TableCard title="Exit Pages">
                <Table
                  rowKey="path"
                  size={tableSize}
                  pagination={false}
                  scroll={{ x: 480 }}
                  columns={[
                    {
                      title: "Exit Page",
                      dataIndex: "path",
                      ellipsis: true,
                    },
                    {
                      title: "Sessions",
                      dataIndex: "sessions",
                      render: formatNumber,
                    },
                    {
                      title: "Visitors",
                      dataIndex: "visitors",
                      render: formatNumber,
                    },
                  ]}
                  dataSource={report?.exitPages || []}
                />
              </TableCard>

            </div>
          </div>

          {/* =====================================
              LIVE VISITORS
          ===================================== */}

          <div>
            <div className="mb-4">
              <h3 className="text-base font-bold text-[#101828]">
                Live Visitor Activity
              </h3>
              <p className="mt-1 text-sm text-[#64748B]">
                Currently active anonymous visitor sessions.
              </p>
            </div>

            <TableCard
              title={
                <span className="flex flex-wrap items-center gap-2">
                  Live Visitors

                  <Tag color="green">
                    {live?.activeSessions ??
                      totals.activeSessions ??
                      0}{" "}
                    Sessions
                  </Tag>
                </span>
              }
            >
              <Table
                rowKey="sessionId"
                size={tableSize}
                pagination={{
                  pageSize: 5,
                  showSizeChanger: true,
                }}
                scroll={{ x: 640 }}
                columns={liveColumns}
                dataSource={liveVisitors}
              />
            </TableCard>
          </div>

        </div>
      </Spin>
    </section>
  );
}