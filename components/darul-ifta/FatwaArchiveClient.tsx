"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { toBanglaDigits } from "@/lib/hijri";
import type { SearchFatwasResult } from "@/lib/darul-ifta/search";
import { DARUL_IFTA_CATEGORIES } from "@/lib/validation/darul-ifta";
import { AskFatwaForm } from "@/components/darul-ifta/AskFatwaForm";
import { FatwaTrackerWidget } from "@/components/darul-ifta/FatwaTrackerWidget";

interface FatwaArchiveClientProps {
  initialData: SearchFatwasResult;
  initialQuery: string;
  initialCategory: string;
}

export function FatwaArchiveClient({
  initialData,
  initialQuery,
  initialCategory,
}: FatwaArchiveClientProps) {
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [archiveData, setArchiveData] =
    useState<SearchFatwasResult>(initialData);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  async function runSearch(params: {
    query: string;
    category: string;
    page?: number;
  }) {
    const cleanQ = params.query.trim();
    const cleanCat = params.category.trim();
    const nextPage = params.page ?? 1;

    setIsLoading(true);
    setFetchError(null);

    const qs = new URLSearchParams();
    if (cleanQ) qs.set("q", cleanQ);
    if (cleanCat) qs.set("category", cleanCat);
    if (nextPage > 1) qs.set("page", String(nextPage));

    if (typeof window !== "undefined") {
      const nextUrl = qs.toString()
        ? `${window.location.pathname}?${qs.toString()}`
        : window.location.pathname;
      window.history.replaceState(null, "", nextUrl);
    }

    try {
      const res = await fetch(`/api/darul-ifta/search?${qs.toString()}`, {
        method: "GET",
        cache: "no-store",
      });
      const json = (await res.json()) as
        | SearchFatwasResult
        | { error?: string };

      if (!res.ok || !("items" in json)) {
        setFetchError(
          ("error" in json && json.error) ||
            "ফতোয়া অনুসন্ধান করতে সাময়িক সমস্যা হচ্ছে।"
        );
      } else {
        setArchiveData(json);
      }
    } catch {
      setFetchError("সার্ভারের সাথে সংযোগ করা যাচ্ছে না। পুনরায় চেষ্টা করুন।");
    } finally {
      setIsLoading(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    runSearch({ query: searchInput, category: activeCategory, page: 1 });
  }

  function handleCategoryClick(categoryBn: string) {
    setActiveCategory(categoryBn);
    runSearch({ query: searchInput, category: categoryBn, page: 1 });
  }

  function handleClear() {
    setSearchInput("");
    setActiveCategory("");
    runSearch({ query: "", category: "", page: 1 });
  }

  return (
    <div className="bg-[#F8F7F2] pb-16">
      {/* Overlapping Multilingual Smart Search Card */}
      <section
        aria-label="Multilingual Fatwa Search"
        className="relative z-10 mx-auto -mt-8 sm:-mt-12 md:-mt-14 max-w-5xl px-4 sm:px-6"
      >
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-md">
          <div className="mb-3.5 flex items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF4EF] text-[#0B4631]">
              <Search className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="text-sm sm:text-base font-bold text-[#1F2937]">
              বাংলা, আরবি বা ইংরেজিতে মাসআলা খুঁজুন •{" "}
              <span className="font-ui font-semibold text-[#0B4631]">
                Search Verified Fatwas
              </span>
            </h2>
          </div>

          <form
            onSubmit={handleFormSubmit}
            className="flex flex-col gap-2.5 sm:flex-row"
            role="search"
          >
            <div className="relative flex-1">
              <label htmlFor="darul-ifta-search-input" className="sr-only">
                Search Verified Fatwas in Bangla, Arabic or English
              </label>
              <input
                id="darul-ifta-search-input"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="বাংলা, আরবি বা ইংরেজিতে মাসআলা বা ফতোয়া নং লিখুন (যেমন: যাকাত, সালাম, 1448-032)..."
                className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 pr-10 text-xs sm:text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="Clear search query"
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-md text-[#4B5563] hover:bg-[#F8F7F2] hover:text-[#1F2937]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0B4631] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#073323] disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Search className="h-4 w-4" aria-hidden="true" />
              )}
              <span>অনুসন্ধান (Search)</span>
            </button>
          </form>

          {/* Category Filter Pills */}
          <div
            role="group"
            aria-label="Filter Fatwas by Category"
            className="mt-4 flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              onClick={() => handleCategoryClick("")}
              className={`inline-flex min-h-[44px] items-center justify-center rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38] ${
                activeCategory === ""
                  ? "border-[#0B4631] bg-[#0B4631] text-white"
                  : "border-[#E5E7EB] bg-white text-[#4B5563] hover:border-[#0B4631]/40 hover:text-[#0B4631]"
              }`}
            >
              সকল / All
            </button>

            {DARUL_IFTA_CATEGORIES.map((cat) => {
              const selected = activeCategory === cat.nameBn;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => handleCategoryClick(cat.nameBn)}
                  className={`inline-flex min-h-[44px] items-center justify-center rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38] ${
                    selected
                      ? "border-[#0B4631] bg-[#0B4631] text-white"
                      : "border-[#E5E7EB] bg-white text-[#4B5563] hover:border-[#0B4631]/40 hover:text-[#0B4631]"
                  }`}
                >
                  <span>
                    {cat.nameBn}{" "}
                    <span className="font-ui opacity-85">({cat.nameEn})</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main 65/35 Content Grid */}
      <div className="mx-auto mt-8 max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Column (65%) — Verified Fatwa Archive */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-3">
              <h2 className="text-base sm:text-lg font-bold text-[#1F2937]">
                ভেরিফায়েড ফতোয়া আর্কাইভ •{" "}
                <span className="font-ui text-sm sm:text-base font-semibold text-[#0B4631]">
                  Verified Fatwa Archive
                </span>
              </h2>
              <span className="inline-flex items-center rounded-full border border-[#0B4631]/20 bg-[#EAF4EF] px-3 py-0.5 text-xs font-bold text-[#0B4631]">
                {toBanglaDigits(archiveData.totalCount)}টি ফতোয়া সংরক্ষিত
              </span>
            </div>

            {fetchError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs sm:text-sm text-red-700"
              >
                {fetchError}
              </div>
            )}

            {isLoading ? (
              <div className="space-y-4" aria-busy="true" aria-label="Loading fatwas">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-44 animate-pulse rounded-xl border border-[#E5E7EB] bg-white p-6"
                  >
                    <div className="h-5 w-40 rounded bg-[#EAF4EF]" />
                    <div className="mt-3 h-6 w-3/4 rounded bg-[#E5E7EB]" />
                    <div className="mt-3 h-12 w-full rounded bg-[#F8F7F2]" />
                  </div>
                ))}
              </div>
            ) : archiveData.items.length === 0 ? (
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
                <p className="text-base font-bold text-[#1F2937]">
                  কোনো ভেরিফায়েড ফতোয়া পাওয়া যায়নি
                </p>
                <p className="mt-1 text-xs sm:text-sm text-[#4B5563]">
                  অন্য কোনো কীওয়ার্ড বা ক্যাটাগরি পরিবর্তন করে চেষ্টা করুন অথবা ডানপাশের ফর্ম থেকে সরাসরি প্রশ্ন করুন।
                </p>
                <button
                  type="button"
                  onClick={handleClear}
                  className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#0B4631] px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#073323]"
                >
                  সকল ভেরিফায়েড ফতোয়া দেখুন
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {archiveData.items.map((item) => (
                  <article
                    key={item.fatwaNumber}
                    className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-sm transition-shadow hover:shadow-md"
                  >
                    {/* Top Meta Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-full bg-[#0B4631] px-3 py-0.5 font-ui text-xs font-bold text-white">
                          Fatwa #{item.fatwaNumber}
                        </span>
                        <span className="inline-flex items-center rounded-full border border-[#C59B38]/35 bg-[#FDF8E8] px-3 py-0.5 text-xs font-semibold text-[#8A691B]">
                          {item.category}{" "}
                          <span className="font-ui ml-1 opacity-85">
                            / {item.categoryEn}
                          </span>
                        </span>
                      </div>
                      <span className="text-xs font-medium text-[#4B5563]">
                        {item.hijriDateLabel}
                      </span>
                    </div>

                    {/* Title */}
                    <h3 className="mt-3 text-base sm:text-lg font-bold leading-snug text-[#1F2937]">
                      <Link
                        href={`/darul-ifta/${encodeURIComponent(item.fatwaNumber)}`}
                        className="hover:text-[#0B4631] transition-colors focus:outline-none focus-visible:underline"
                      >
                        {item.questionTitleBn}
                      </Link>
                    </h3>

                    {/* Snippet */}
                    <p className="mt-2 line-clamp-3 text-xs sm:text-sm leading-relaxed text-[#4B5563]">
                      {item.answerSnippetBn}
                    </p>

                    {/* Footer Action Row */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-3.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8A691B]">
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-[#C59B38]"
                          aria-hidden="true"
                        />
                        <span>{item.approvedByLabelBn}</span>
                      </span>

                      <Link
                        href={`/darul-ifta/${encodeURIComponent(item.fatwaNumber)}`}
                        className="inline-flex min-h-[44px] items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0B4631] hover:text-[#073323] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38] rounded-md px-1"
                      >
                        <span>পূর্ণাঙ্গ ফতোয়া পড়ুন (PDF)</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Pagination */}
            {archiveData.totalPages > 1 && (
              <nav
                aria-label="Fatwa Archive Pagination"
                className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 shadow-xs"
              >
                <button
                  type="button"
                  disabled={archiveData.page <= 1 || isLoading}
                  onClick={() =>
                    runSearch({
                      query: searchInput,
                      category: activeCategory,
                      page: archiveData.page - 1,
                    })
                  }
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[#E5E7EB] px-3.5 py-2 text-xs font-semibold text-[#1F2937] hover:bg-[#EAF4EF] disabled:opacity-45"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>পূর্ববর্তী</span>
                </button>

                <span className="text-xs font-semibold text-[#4B5563]">
                  পৃষ্ঠা {toBanglaDigits(archiveData.page)} /{" "}
                  {toBanglaDigits(archiveData.totalPages)}
                </span>

                <button
                  type="button"
                  disabled={
                    archiveData.page >= archiveData.totalPages || isLoading
                  }
                  onClick={() =>
                    runSearch({
                      query: searchInput,
                      category: activeCategory,
                      page: archiveData.page + 1,
                    })
                  }
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[#E5E7EB] px-3.5 py-2 text-xs font-semibold text-[#1F2937] hover:bg-[#EAF4EF] disabled:opacity-45"
                >
                  <span>পরবর্তী</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </nav>
            )}
          </div>

          {/* Right Sidebar (35%) */}
          <aside className="lg:col-span-4 space-y-5">
            <AskFatwaForm />
            <FatwaTrackerWidget />

            {/* Shariah Policy Disclaimer Card */}
            <div className="rounded-xl border border-[#C59B38]/40 bg-[#FDF8E8] p-5">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#8A691B]">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  শরয়ী সতর্কবার্তা ও ফতোয়ার নীতিমালা •{" "}
                  <span className="font-ui">Shariah Policy</span>
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#4B5563]">
                হানাফি ফিকহের নির্ভরযোগ্য কিতাবসমূহের আলোকে জামিয়া মাদ্রাসার মুফতিয়ানে কিরাম ফতোয়া প্রদান করেন। বিচারিক জটিলতা, তালাক, ফারায়েজ বা সম্পত্তি সংক্রান্ত পারিবারিক বিবাদের চূড়ান্ত ফয়সালার জন্য দারুল ইফতায় সরাসরি যোগাযোগ করার অনুরোধ রইল।
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
