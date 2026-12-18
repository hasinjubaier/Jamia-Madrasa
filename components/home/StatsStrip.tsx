import { GraduationCap, Library, MoonStar, UserCheck } from "lucide-react";

interface StatsStripProps {
  departmentCountLabel?: string;
}

export function StatsStrip({ departmentCountLabel = "১২+" }: StatsStripProps) {
  const stats = [
    {
      value: "৩,৫০০+",
      label: "ছাত্র ও শিক্ষার্থী",
      mobileLabel: "ছাত্র ও শিক্ষার্থী",
      icon: GraduationCap,
    },
    {
      value: "৮৫+",
      label: "অভিজ্ঞ উস্তাদ",
      mobileLabel: "অভিজ্ঞ উস্তাদ",
      icon: UserCheck,
    },
    {
      value: departmentCountLabel,
      label: "শিক্ষা বিভাগ",
      mobileLabel: "শিক্ষা বিভাগ",
      icon: Library,
    },
    {
      value: "১০০%",
      label: "লিল্লাহ বোর্ডিং সুবিধা",
      mobileLabel: "লিল্লাহ বোর্ডিং",
      icon: MoonStar,
    },
  ];

  return (
    <section aria-label="Institutional statistics">
      {/* Desktop (>= 768px): Attached translucent emerald bottom bar */}
      <div className="hidden md:block bg-[#10573E] border-t border-white/15 text-white">
        <div className="mx-auto grid max-w-5xl grid-cols-4 divide-x divide-white/15 px-4">
          {stats.map((stat) => (
            <div key={stat.label} className="px-4 py-4 text-center">
              <div className="text-xl lg:text-[22px] font-bold tracking-tight text-white">
                {stat.value}
              </div>
              <div className="mt-0.5 text-xs font-medium text-[#FDF8E8]/90">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Mobile (< 768px): Clean 2x2 grid of white rounded cards on #F8F7F2 */}
      <div className="md:hidden bg-[#F8F7F2] px-4 pt-5 pb-1">
        <div className="mx-auto grid max-w-xl grid-cols-2 gap-3">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] px-3.5 py-3.5 shadow-sm"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF4EF] text-[#0B4631]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="text-base font-bold leading-tight text-[#1F2937]">
                    {stat.value}
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium leading-snug text-[#4B5563]">
                    {stat.mobileLabel}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
