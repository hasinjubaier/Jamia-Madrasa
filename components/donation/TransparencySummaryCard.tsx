import React from "react";
import { Download, ShieldCheck } from "lucide-react";
import { formatBdtNumberBn } from "@/lib/zakat";

interface TransparencySummaryCardProps {
  verifiedCount: number;
  totalVerifiedBdt: number;
}

const ALLOCATION_BARS = [
  {
    label: "লিল্লাহ বোর্ডিং (Lillah Boarding)",
    pct: 45,
    colorClass: "bg-[#0B4631]",
    badgeClass: "bg-[#EAF4EF] text-[#0B4631]",
  },
  {
    label: "যাকাত ও ফিতরা (Zakat & Fitrah)",
    pct: 27,
    colorClass: "bg-[#C59B38]",
    badgeClass: "bg-[#FDF8E8] text-[#8A691B]",
  },
  {
    label: "নির্মাণ ও অবকাঠামো (Construction)",
    pct: 18,
    colorClass: "bg-[#B0882C]",
    badgeClass: "bg-[#FDF8E8] text-[#8A691B]",
  },
  {
    label: "চিকিৎসা ও সাধারণ সদকা (Medical & Welfare)",
    pct: 10,
    colorClass: "bg-[#64748B]",
    badgeClass: "bg-[#F1F5F9] text-[#475569]",
  },
];

export function TransparencySummaryCard({
  verifiedCount,
  totalVerifiedBdt,
}: TransparencySummaryCardProps) {
  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-6 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#1F2937]">
            বার্ষিক আর্থিক স্বচ্ছতা সারসংক্ষেপ{" "}
            <span className="font-ui text-xs font-semibold text-[#4B5563]">
              (Financial Transparency)
            </span>
          </h2>
          <p className="mt-0.5 font-ui text-xs text-[#4B5563]">
            FY 2025-2026 Audited Fund Allocation
          </p>
        </div>
      </div>

      {/* Live Neon Verified Ledger Badge */}
      <div className="mt-3.5 flex items-center gap-2 rounded-lg border border-[#0B4631]/15 bg-[#EAF4EF] px-3 py-2 text-xs text-[#0B4631]">
        <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          যাচাইকৃত অনলাইন রসিদ:{" "}
          <strong>{formatBdtNumberBn(verifiedCount)} টি</strong>
          {totalVerifiedBdt > 0 && (
            <> • মোট ৳ {formatBdtNumberBn(totalVerifiedBdt)}</>
          )}
        </span>
      </div>

      {/* Horizontal Allocation Progress Bars */}
      <div className="mt-4 space-y-3.5">
        {ALLOCATION_BARS.map((item) => (
          <div key={item.label}>
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#1F2937] mb-1">
              <span>{item.label}</span>
              <span
                className={`inline-flex rounded px-1.5 py-0.5 font-ui text-[11px] font-bold ${item.badgeClass}`}
              >
                {item.pct}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
              <div
                className={`h-full rounded-full ${item.colorClass}`}
                style={{ width: `${item.pct}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <a
        href="/api/donation/audit-report"
        download
        className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#0B4631]/35 bg-[#F8F7F2] hover:bg-[#EAF4EF] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0B4631] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
      >
        <span>বিস্তারিত অডিট রিপোর্ট ডাউনলোড (PDF)</span>
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
      </a>
    </div>
  );
}
