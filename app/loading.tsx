export default function GlobalLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="পৃষ্ঠা লোড হচ্ছে"
      className="bg-[#F8F7F2] pb-14"
    >
      {/* Branded Emerald Banner Silhouette */}
      <div className="bg-gradient-to-br from-[#073323] via-[#0B4631] to-[#073323] py-12 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 space-y-3">
          <div className="mx-auto h-3 w-36 rounded-full bg-white/15 animate-pulse" />
          <div className="mx-auto h-9 w-72 sm:w-96 rounded-lg bg-white/20 animate-pulse" />
          <div className="mx-auto h-5 w-52 sm:w-72 rounded bg-[#FDF8E8]/25 animate-pulse" />
        </div>
      </div>

      {/* Content Shimmer Grid */}
      <div className="mx-auto mt-8 max-w-6xl px-4 sm:px-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-4">
          <div className="h-44 rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xs animate-pulse space-y-3">
            <div className="h-5 w-44 rounded bg-[#EAF4EF]" />
            <div className="h-6 w-3/4 rounded bg-[#E5E7EB]" />
            <div className="h-14 w-full rounded bg-[#F8F7F2]" />
          </div>
          <div className="h-44 rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xs animate-pulse space-y-3">
            <div className="h-5 w-40 rounded bg-[#EAF4EF]" />
            <div className="h-6 w-2/3 rounded bg-[#E5E7EB]" />
            <div className="h-14 w-full rounded bg-[#F8F7F2]" />
          </div>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <div className="h-64 rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xs animate-pulse space-y-3">
            <div className="h-5 w-48 rounded bg-[#FDF8E8]" />
            <div className="h-10 w-full rounded-lg bg-[#F8F7F2]" />
            <div className="h-10 w-full rounded-lg bg-[#F8F7F2]" />
            <div className="h-11 w-full rounded-lg bg-[#EAF4EF]" />
          </div>
        </div>
      </div>
    </div>
  );
}
