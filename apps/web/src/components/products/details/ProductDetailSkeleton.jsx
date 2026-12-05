function Skeleton({ className = "" }) {
  return (
    <div
      className={`animate-pulse rounded-lg bg-slate-200 ${className}`}
    />
  );
}

export default function ProductDetailSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 sm:py-6 lg:px-8"
      aria-label="Loading product details"
      aria-busy="true"
    >
      <Skeleton className="mb-5 h-4 w-56" />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-10">
        <div className="flex min-w-0 flex-col gap-2 lg:col-span-6 lg:flex-row-reverse lg:items-center lg:gap-3">
          <Skeleton className="aspect-square w-full min-w-0 flex-1 rounded-2xl" />
          <div className="flex min-w-0 gap-2 overflow-hidden lg:hidden">
            {[1, 2, 3, 4].map((item) => (
              <Skeleton
                key={item}
                className="h-16 w-16 shrink-0 rounded-xl"
              />
            ))}
          </div>
          <div className="hidden max-h-[480px] gap-2 lg:flex lg:w-[82px] lg:shrink-0 lg:flex-col">
            {[1, 2, 3, 4].map((item) => (
              <Skeleton
                key={item}
                className="h-[72px] w-[72px] shrink-0 rounded-xl"
              />
            ))}
          </div>
        </div>

        <div className="space-y-5 lg:col-span-6">
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-6 w-24 rounded-md" />
            <Skeleton className="h-5 w-36 rounded-md" />
          </div>

          <div className="space-y-2">
            <Skeleton className="h-8 w-5/6" />
            <Skeleton className="h-8 w-1/2" />
          </div>

          <Skeleton className="h-5 w-52" />

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex items-baseline gap-3">
              <Skeleton className="h-9 w-36" />
              <Skeleton className="h-5 w-20" />
              <Skeleton className="h-6 w-16 rounded-lg" />
            </div>
            <Skeleton className="mt-3 h-4 w-28" />
            <div className="mt-4 border-t border-[#E2E8F0] pt-3">
              <Skeleton className="h-4 w-40" />
            </div>
          </div>

          <div className="space-y-4">
            {[1, 2].map((group) => (
              <div key={group} className="space-y-2.5">
                <Skeleton className="h-4 w-28" />
                <div className="flex flex-wrap gap-2">
                  <Skeleton className="h-10 w-24 rounded-xl" />
                  <Skeleton className="h-10 w-24 rounded-xl" />
                  <Skeleton className="h-10 w-24 rounded-xl" />
                </div>
              </div>
            ))}
          </div>

          <Skeleton className="h-10 w-44 rounded-xl" />
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <Skeleton className="h-12 rounded-xl" />
            <Skeleton className="h-12 rounded-xl" />
          </div>

          <div className="rounded-2xl border border-[#D7E7FF] bg-[#F8FAFF] p-4">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="mt-3 h-11 w-full rounded-xl" />
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {[1, 2, 3, 4].map((item) => (
          <Skeleton key={item} className="h-14 rounded-xl" />
        ))}
      </div>

      <div className="mt-12 border-t border-[#E2E8F0] pt-8">
        <div className="flex gap-2.5 overflow-hidden">
          {[1, 2, 3, 4].map((tab) => (
            <Skeleton key={tab} className="h-10 w-32 shrink-0 rounded-xl" />
          ))}
        </div>
        <Skeleton className="mt-5 h-44 w-full rounded-2xl" />
      </div>
    </div>
  );
}
