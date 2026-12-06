export function SkeletonDashboard() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat tampilan">
      {/* Header skeleton */}
      <div className="space-y-2">
        <div className="skeleton-shimmer h-3 w-36 rounded-md" />
        <div className="skeleton-shimmer h-7 w-72 max-w-full rounded-md" />
        <div className="skeleton-shimmer h-4 w-96 max-w-full rounded-md" />
      </div>

      {/* 4 KPI cards skeleton */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1D36]"
          >
            <div className="flex items-center justify-between">
              <div className="skeleton-shimmer h-3 w-20 rounded" />
              <div className="skeleton-shimmer h-4 w-4 rounded" />
            </div>
            <div className="skeleton-shimmer mt-4 h-8 w-28 rounded-md" />
            <div className="mt-3 flex items-center justify-between">
              <div className="skeleton-shimmer h-3 w-24 rounded" />
              <div className="skeleton-shimmer h-5 w-14 rounded" />
            </div>
            <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className="skeleton-shimmer h-3 w-full rounded" />
            </div>
          </div>
        ))}
      </div>

      {/* Chart containers skeleton */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {[1, 2].map((i) => (
          <div
            key={i}
            className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1D36]"
          >
            <div className="skeleton-shimmer h-4 w-48 rounded" />
            <div className="skeleton-shimmer mt-2 h-3 w-64 max-w-full rounded" />
            <div className="skeleton-shimmer mt-5 h-56 w-full rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function SkeletonAnalysis() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Menjalankan analisis kualitas air">
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1D36]">
        <div className="skeleton-shimmer h-4 w-44 rounded" />
        <div className="skeleton-shimmer mt-3 h-4 w-full rounded" />
        <div className="skeleton-shimmer mt-2 h-4 w-11/12 rounded" />
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <div className="skeleton-shimmer h-12 w-full rounded-lg" />
            <div className="skeleton-shimmer h-12 w-full rounded-lg" />
          </div>
          <div className="skeleton-shimmer h-28 w-full rounded-lg" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="skeleton-shimmer h-44 rounded-xl border border-slate-200 dark:border-slate-800" />
        <div className="skeleton-shimmer h-44 rounded-xl border border-slate-200 dark:border-slate-800" />
      </div>
    </div>
  );
}
