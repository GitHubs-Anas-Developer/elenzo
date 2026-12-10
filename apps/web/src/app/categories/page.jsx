import CategoriesBanner from "@/components/categories/CategoriesBanner";
import CategoryGrid from "@/components/categories/CategoryGrid";
import RecentlyViewed from "@/components/recently-viewed/RecentlyViewed";
import Breadcrumb from "@/components/common/Breadcrumb";

export const metadata = {
  title: "Shop by Category",
  description:
    "Explore electronics, gadgets, and smart accessories organized across ELENZO departments.",
  alternates: { canonical: "/categories" },
};

export default function CategoriesPage() {
  return (
    <main className="w-full bg-white pb-6 sm:pb-8">
      <div className="mx-auto w-full max-w-[1360px] px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        <Breadcrumb items={[{ label: "Categories" }]} className="mb-5" />

        <CategoriesBanner />

        <section aria-labelledby="category-grid-heading">
          <h2 id="category-grid-heading" className="sr-only">
            Categories
          </h2>
          <CategoryGrid />
        </section>

        <section
          className="mt-8 sm:mt-10 [&:not(:has(section))]:hidden"
          aria-label="Recently viewed products"
        >
          <RecentlyViewed
            title="Recently Viewed Products"
            limit={10}
          />
        </section>
      </div>
    </main>
  );
}
