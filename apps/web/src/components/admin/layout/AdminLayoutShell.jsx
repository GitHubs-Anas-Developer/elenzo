"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Breadcrumb, Drawer, Layout } from "antd";
import { Home } from "lucide-react";

import AdminSidebar from "./AdminSidebar";
import AdminHeader from "./AdminHeader";
import { resolveAdminPageMeta } from "./adminNavigation";

const { Sider, Content } = Layout;

export default function AdminLayoutShell({ children }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const { breadcrumbs } = resolveAdminPageMeta(pathname);

  const breadcrumbItems = [
    {
      key: "home",
      title: (
        <Link
          href="/admin"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#0755E9]"
        >
          <span>Admin</span>
        </Link>
      ),
    },
    ...breadcrumbs.map((crumb, index) => ({
      key: `${crumb.label}-${index}`,
      title: crumb.href ? (
        <Link
          href={crumb.href}
          className="text-xs font-medium text-[#64748B] hover:text-[#0755E9]"
        >
          {crumb.label}
        </Link>
      ) : (
        <span className="text-xs font-semibold text-[#101828] capitalize">
          {crumb.label}
        </span>
      ),
    })),
  ];

  return (
    <Layout className="elz-admin-root min-h-screen !bg-[#F8FAFC]">
      {/* Desktop Collapsible Sider */}
      <Sider
        width={256}
        collapsedWidth={76}
        collapsed={collapsed}
        trigger={null}
        className="elz-admin-sider hidden !border-r !border-[#E2E8F0] !bg-white lg:block"
        style={{
          position: "sticky",
          top: 0,
          height: "100vh",
          overflow: "hidden",
        }}
      >
        <AdminSidebar collapsed={collapsed} />
      </Sider>

      {/* Mobile Drawer Navigation */}
      <Drawer
        placement="left"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        rootClassName="elz-admin-drawer-root"
        styles={{
          body: { padding: 0 },
          wrapper: { width: "min(296px, 86vw)" },
        }}
        closable={false}
        className="elz-admin-drawer lg:hidden"
      >
        <AdminSidebar
          collapsed={false}
          onNavigate={() => setMobileOpen(false)}
        />
      </Drawer>

      {/* Main Content Area */}
      <Layout className="elz-admin-main min-w-0 flex-1 !bg-[#F8FAFC]">
        <AdminHeader
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
          onOpenMobileDrawer={() => setMobileOpen(true)}
        />

        {/* Breadcrumb Strip */}
        <div className="elz-admin-breadcrumbs border-b border-[#E2E8F0] bg-white py-2.5">
          <div className="elz-admin-breadcrumb-inner mx-auto w-full max-w-[1600px]">
            <Breadcrumb items={breadcrumbItems} />
          </div>
        </div>

        <Content className="elz-admin-content w-full min-w-0 flex-1 !p-0">
          <div className="elz-admin-page-frame mx-auto w-full min-w-0 max-w-[1600px]">
            <div className="elz-admin-page">{children}</div>
          </div>
        </Content>
      </Layout>
    </Layout>
  );
}
