import { Suspense } from "react";
import HeroBanner from "@/components/home/HeroBanner";
import HomeClient from "@/components/home/HomeClient";
import { canonicalUrl } from "@/lib/seo";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";
const HERO_BANNERS_REVALIDATE_SECONDS = 30;

export const metadata = {
  alternates: { canonical: canonicalUrl("/") },
};

async function getInitialHeroBanners() {
  const endpoint = `${API_BASE_URL.replace(/\/+$/, "")}/banners/active?placement=home&position=hero`;

  try {
    const response = await fetch(endpoint, {
      headers: { Accept: "application/json" },
      next: { revalidate: HERO_BANNERS_REVALIDATE_SECONDS },
    });

    if (!response.ok) {
      throw new Error(`Hero banner API returned HTTP ${response.status}`);
    }

    const payload = await response.json();
    return Array.isArray(payload?.data) ? payload.data : [];
  } catch (error) {
    console.error("Failed to fetch initial homepage hero banners:", error);
    return [];
  }
}

export default async function HomePage() {
  const initialHeroBanners = await getInitialHeroBanners();

  return (
    <Suspense
      fallback={
        <HeroBanner initialBanners={initialHeroBanners} featuredLoading />
      }
    >
      <HomeClient initialHeroBanners={initialHeroBanners} />
    </Suspense>
  );
}
