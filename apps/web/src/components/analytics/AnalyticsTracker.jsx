"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  getAnalyticsHeartbeatInterval,
  sendAnalyticsHeartbeat,
  trackAnalyticsEvent,
} from "@/lib/analyticsTracking";

export default function AnalyticsTracker() {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const lastTrackedPage = useRef("");
  const lastTrackedSearch = useRef("");
  const query = searchParams.toString();

  useEffect(() => {
    if (lastTrackedPage.current === pathname) return;
    lastTrackedPage.current = pathname;

    const path = pathname || "/";
    void trackAnalyticsEvent("page_view", {
      path,
      title: document.title,
    });
    void sendAnalyticsHeartbeat(path);

    if (path.startsWith("/categories")) {
      void trackAnalyticsEvent("category_view", {
        path,
        category: path.split("/")[2] || "",
      });
    }
  }, [pathname]);

  useEffect(() => {
    if (pathname !== "/products") {
      lastTrackedSearch.current = "";
      return;
    }
    const searchTerm = new URLSearchParams(query).get("search") || "";
    if (!searchTerm || lastTrackedSearch.current === searchTerm) return;
    lastTrackedSearch.current = searchTerm;
    void trackAnalyticsEvent("search", { path: pathname });
  }, [pathname, query]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void sendAnalyticsHeartbeat(pathname || "/");
    }, getAnalyticsHeartbeatInterval());
    return () => window.clearInterval(timer);
  }, [pathname]);

  return null;
}
