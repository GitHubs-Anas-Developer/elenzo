import Link from "next/link";
import { ArrowLeft, ArrowRight, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-[68vh] items-center bg-[#F8FAFC] px-4 py-16 sm:px-6 lg:px-8">
      <section className="mx-auto w-full max-w-3xl rounded-[28px] border border-[#E5E7EB] bg-white px-6 py-12 text-center shadow-[0_12px_40px_rgba(16,24,40,0.06)] sm:px-12 sm:py-16">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#0755E9]">
          <Compass size={25} strokeWidth={1.8} aria-hidden="true" />
        </div>

        <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-[#0755E9]">
          ELENZO Store
        </p>
        <p className="mt-2 text-6xl font-extrabold tracking-[-0.06em] text-[#082B70] sm:text-7xl">
          404
        </p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#101828] sm:text-3xl">
          We can’t find that page
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-[#64748B] sm:text-base">
          The link may be outdated or the page may have moved. Explore the store
          to find the gadgets and accessories you’re looking for.
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/products"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0755E9] px-5 text-sm font-bold text-white transition hover:bg-[#0645C4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0755E9] focus-visible:ring-offset-2"
          >
            Explore products <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-5 text-sm font-bold text-[#101828] transition hover:border-[#0755E9]/35 hover:bg-[#F8FAFC]"
          >
            <ArrowLeft size={16} aria-hidden="true" /> Back to home
          </Link>
        </div>
      </section>
    </main>
  );
}
