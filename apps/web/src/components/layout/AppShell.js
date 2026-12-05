"use client";

import { usePathname } from "next/navigation";

import Navbar from "./Navbar";
import Footer from "./Footer";
import AnnouncementBar from "../home/AnnouncementBar";
import BottomNavigation from "./BottomNavigation";
import PageTransition from "@/components/motion/PageTransition";
import AnalyticsConsent from "@/components/analytics/AnalyticsConsent";

const AUTH_ROUTES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
];

function AppShellContent({ children }) {
  const pathname = usePathname() || "/";

  // Admin routes
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");

  // Authentication routes
  const isAuthRoute = AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  // Keep the admin workspace outside the storefront design system.
  if (isAdminRoute) {
    return (
      <main className="min-h-screen flex-1 bg-white">
        <PageTransition>{children}</PageTransition>
      </main>
    );
  }

  // Authentication pages use the storefront design system without store navigation.
  if (isAuthRoute) {
    return (
      <div className="elz-storefront elz-storefront--auth">
        <PageTransition>{children}</PageTransition>
        <AnalyticsConsent />
      </div>
    );
  }

  // Store Layout
  return (
    <div className="elz-storefront">
      <AnnouncementBar />

      <Navbar />

      <div className="elz-storefront__main flex-1">
        <PageTransition>{children}</PageTransition>
      </div>

      <Footer />

      {/* Mobile Bottom Navigation */}
      <BottomNavigation />
      <AnalyticsConsent />
    </div>
  );
}

export default function AppShell({ children }) {
  return <AppShellContent>{children}</AppShellContent>;
}
