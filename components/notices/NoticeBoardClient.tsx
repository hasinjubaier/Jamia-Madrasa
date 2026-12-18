"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Bell, Calendar, Download, Pin, Sparkles } from "lucide-react";
import {
  filterNoticesByCategory,
  NOTICE_CATEGORIES,
  resolveNoticeCategoryFilter,
  type NoticeCategoryKey,
  type SerializedNoticeItem,
} from "@/lib/notices/queries";

interface NoticeBoardClientProps {
  notices: SerializedNoticeItem[];
  initialCategory?: string;
}

export function NoticeBoardClient({
  notices,
  initialCategory = "ALL",
}: NoticeBoardClientProps) {
  const searchParams = useSearchParams();
  const urlCategory = searchParams?.get("category");
  const [selectedCategory, setSelectedCategory] = useState<NoticeCategoryKey>(
    () => resolveNoticeCategoryFilter(urlCategory || initialCategory)
  );

  const visibleNotices = filterNoticesByCategory(notices, selectedCategory);

  function handleSelectCategory(key: NoticeCategoryKey) {
    setSelectedCategory(key);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (key === "ALL") {
        url.searchParams.delete("category");
      } else {
        url.searchParams.set("category", key);
      }
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }
  }

  return (
    <section aria-label="Notice Board and Circulars">
      {/* Header Row */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF4EF] text-[#0B4631]">
            <Bell className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="text-lg sm:text-xl font-bold text-[#1F2937]">
            নোটিশ বোর্ড ও বিজ্ঞপ্তি •{" "}
            <span className="font-ui text-base sm:text-lg font-semibold text-[#0B4631]">
              Notice Board &amp; Circulars
            </span>
          </h2>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div
        role="tablist"
        aria-label="Notice categories"
        className="mb-6 flex flex-wrap items-center gap-2"
      >
        {NOTICE_CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelectCategory(cat.key)}
              className={`inline-flex min-h-[44px] items-center justify-center rounded-full border px-4 py-1.5 text-xs sm:text-[13px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38] ${
                isActive
                  ? "border-[#0B4631] bg-[#0B4631] text-white shadow-xs"
                  : "border-[#E5E7EB] bg-white text-[#4B5563] hover:border-[#0B4631]/40 hover:text-[#0B4631]"
              }`}
            >
              <span>
                {cat.labelBn}{" "}
                <span className="font-ui opacity-85">({cat.labelEn})</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Stacked Notice Cards */}
      {visibleNotices.length === 0 ? (
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
          <p className="text-base font-bold text-[#1F2937]">
            এই ক্যাটাগরিতে কোনো নোটিশ পাওয়া যায়নি
          </p>
          <p className="mt-1 text-xs sm:text-sm text-[#4B5563]">
            সকল বিজ্ঞপ্তি দেখতে “সকল নোটিশ (All Notices)” ট্যাব নির্বাচন করুন।
          </p>
          <button
            type="button"
            onClick={() => handleSelectCategory("ALL")}
            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#0B4631] px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#073323]"
          >
            সকল নোটিশ দেখুন
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleNotices.map((notice) => (
            <article
              key={notice.id}
              className="rounded-xl border border-[#E5E7EB] bg-white p-5 md:p-6 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0 flex-1 space-y-2">
                  {/* Status Pills & Date */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {notice.isPinned ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#C59B38]/50 bg-[#FDF8E8] px-3 py-0.5 text-[11px] font-bold text-[#8A691B]">
                        <Pin className="h-3 w-3" aria-hidden="true" />
                        <span>পিন্ড নোটিশ • PINNED</span>
                      </span>
                    ) : notice.isNew ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#0B4631]/20 bg-[#EAF4EF] px-3 py-0.5 text-[11px] font-bold text-[#0B4631]">
                        <Sparkles className="h-3 w-3 text-[#C59B38]" aria-hidden="true" />
                        <span>NEW • নতুন বিজ্ঞপ্তি</span>
                      </span>
                    ) : null}

                    <span className="inline-flex items-center rounded-full border border-[#E5E7EB] bg-[#F8F7F2] px-2.5 py-0.5 text-[11px] font-medium text-[#4B5563]">
                      {notice.category}
                    </span>

                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5563]">
                      <Calendar className="h-3.5 w-3.5 text-[#0B4631]" aria-hidden="true" />
                      <span>{notice.hijriDateLabel}</span>
                    </span>
                  </div>

                  {/* Notice Title & Summary */}
                  <h3 className="text-base sm:text-lg font-bold leading-snug text-[#1F2937]">
                    {notice.titleBn}
                  </h3>
                  <p className="line-clamp-2 text-xs sm:text-sm leading-relaxed text-[#4B5563]">
                    {notice.summaryBn}
                  </p>
                </div>

                {/* Right Download Button */}
                <div className="shrink-0">
                  <a
                    href={notice.pdfUrl}
                    download
                    className="inline-flex min-h-[44px] w-full md:w-auto items-center justify-center gap-2 rounded-lg bg-[#0B4631] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#073323] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
                  >
                    <span>নোটিশ ডাউনলোড (PDF) ↓</span>
                    <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
