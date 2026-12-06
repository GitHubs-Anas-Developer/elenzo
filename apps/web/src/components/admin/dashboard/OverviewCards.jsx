"use client";

import { motion, useReducedMotion } from "motion/react";
import {
  Ban,
  Clock,
  IndianRupee,
  Loader,
  Package,
  RotateCcw,
  ShoppingCart,
  Users,
} from "lucide-react";
import AdminStatCard from "@/components/admin/ui/AdminStatCard";
import { formatAdminCurrency } from "@/components/admin/ui/adminTokens";

export default function OverviewCards({ overview, orderStats = {}, loading }) {
  const shouldReduceMotion = useReducedMotion();
  const cards = [
    {
      title: "Total Revenue",
      value: formatAdminCurrency(overview?.totalRevenue ?? 0),
      subtitle: "Net paid non-cancelled",
      href: "/admin/analytics",
      icon: IndianRupee,
      tone: "primary",
    },
    {
      title: "Total Orders",
      value: (overview?.totalOrders ?? 0).toLocaleString("en-IN"),
      subtitle: "All-time customer orders",
      href: "/admin/orders",
      icon: ShoppingCart,
      tone: "indigo",
    },
    {
      title: "Total Customers",
      value: (overview?.totalCustomers ?? 0).toLocaleString("en-IN"),
      subtitle: "Registered accounts",
      href: "/admin/users",
      icon: Users,
      tone: "emerald",
    },
    {
      title: "Total Products",
      value: (overview?.totalProducts ?? 0).toLocaleString("en-IN"),
      subtitle: `${overview?.activeProducts ?? 0} active · ${overview?.lowStockProducts ?? 0} low stock`,
      href: "/admin/products",
      icon: Package,
      tone: "sky",
    },
    {
      title: "Pending Orders",
      value: (orderStats?.Pending ?? 0).toLocaleString("en-IN"),
      subtitle: "Awaiting confirmation",
      href: "/admin/orders?status=Pending",
      icon: Clock,
      tone: "amber",
    },
    {
      title: "Processing Orders",
      value: (orderStats?.Processing ?? 0).toLocaleString("en-IN"),
      subtitle: "Preparing for dispatch",
      href: "/admin/orders?status=Processing",
      icon: Loader,
      tone: "primary",
    },
    {
      title: "Cancelled Orders",
      value: (orderStats?.Cancelled ?? 0).toLocaleString("en-IN"),
      subtitle: "Cancelled by user or admin",
      href: "/admin/orders?status=Cancelled",
      icon: Ban,
      tone: "rose",
    },
    {
      title: "Pending Refunds",
      value: (overview?.pendingRefunds ?? 0).toLocaleString("en-IN"),
      subtitle: "Requires settlement or sync",
      href: "/admin/refunds",
      icon: RotateCcw,
      tone: "orange",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card, index) => (
        <motion.div
          key={card.title}
          initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: shouldReduceMotion ? 0 : 0.24,
            delay: shouldReduceMotion ? 0 : index * 0.03,
          }}
        >
          <AdminStatCard
            title={card.title}
            value={card.value}
            subtitle={card.subtitle}
            href={card.href}
            icon={card.icon}
            tone={card.tone}
            loading={loading}
          />
        </motion.div>
      ))}
    </div>
  );
}
