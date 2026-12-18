import React from "react";
import { BookOpen, Download } from "lucide-react";
import type { KitabPdfItem } from "@/lib/library/media";

function KitabGeometricCover({ index }: { index: number }) {
  const accent = index % 2 === 0 ? "#0B4631" : "#073323";
  return (
    <svg
      viewBox="0 0 56 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-16 w-12 shrink-0 rounded-md shadow-xs"
    >
      <rect width="56" height="72" rx="4" fill={accent} />
      <rect
        x="4"
        y="4"
        width="48"
        height="64"
        rx="2"
        stroke="#C59B38"
        strokeOpacity="0.85"
        strokeWidth="1.2"
      />
      <path
        d="M28 16L36 24L28 32L20 24L28 16Z"
        stroke="#C59B38"
        strokeWidth="1.2"
        fill="#C59B38"
        fillOpacity="0.18"
      />
      <line x1="14" y1="42" x2="42" y2="42" stroke="#FDF8E8" strokeOpacity="0.7" strokeWidth="1.4" />
      <line x1="18" y1="48" x2="38" y2="48" stroke="#C59B38" strokeOpacity="0.8" strokeWidth="1.2" />
      <rect x="0" y="0" width="5" height="72" fill="#041F15" fillOpacity="0.45" />
    </svg>
  );
}

export function KutubkhanaGrid({ kitabs }: { kitabs: KitabPdfItem[] }) {
  return (
    <section aria-label="Digital Kutubkhana PDF Archive">
      <div className="mb-4 flex items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF4EF] text-[#0B4631]">
          <BookOpen className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#1F2937]">
            ডিজিটাল কুতুবখানা{" "}
            <span className="font-ui text-sm sm:text-base font-semibold text-[#0B4631]">
              (Digital Kutubkhana PDF)
            </span>
          </h2>
          <p className="text-xs text-[#4B5563]">
            ইসলামী কিতাব ও পাঠ্যসূচি আর্কাইভ
          </p>
        </div>
      </div>

      {kitabs.length === 0 ? (
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 text-center text-xs text-[#4B5563]">
          কোনো কিতাব এখনো যুক্ত হয়নি।
        </div>
      ) : (
        <div className="space-y-3.5">
          {kitabs.map((kitab, idx) => (
            <article
              key={kitab.id}
              className="flex flex-col gap-3 rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <KitabGeometricCover index={idx} />
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-[15px] font-bold text-[#1F2937]">
                    {kitab.titleBn}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#4B5563]">
                    {kitab.authorOrSpeaker}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2.5 sm:justify-end shrink-0">
                <span className="inline-flex items-center rounded-full border border-[#E5E7EB] bg-[#F8F7F2] px-2.5 py-0.5 font-ui text-[11px] font-semibold text-[#4B5563]">
                  {kitab.fileSizeLabel}
                </span>
                <a
                  href={kitab.downloadUrl}
                  download
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#0B4631] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#073323] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
                >
                  <span>ডাউনলোড PDF ↓</span>
                  <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
