"use client";

import React, { useMemo, useState } from "react";
import {
  Building2,
  CheckCircle2,
  FileDown,
  HandCoins,
  Plus,
  Scale,
  Search,
  Wallet,
} from "lucide-react";
import { toBanglaDigits } from "@/lib/hijri";
import type {
  ShariahFundTotals,
  UnifiedLedgerRowDto,
} from "@/lib/portal/accounts-ledger";
import {
  KhorakiEntryModal,
  type KhorakiStudentOption,
} from "@/components/portal/admin/KhorakiEntryModal";

interface AccountsLedgerClientProps {
  initialTotals: ShariahFundTotals;
  initialRows: UnifiedLedgerRowDto[];
  students: KhorakiStudentOption[];
  defaultBillingMonth: string;
}

export function AccountsLedgerClient({
  initialTotals,
  initialRows,
  students,
  defaultBillingMonth,
}: AccountsLedgerClientProps) {
  const [totals, setTotals] = useState(initialTotals);
  const [rows, setRows] = useState(initialRows);
  const [modalOpen, setModalOpen] = useState(false);

  const [fundFilter, setFundFilter] = useState<string>("ALL");
  const [channelFilter, setChannelFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((row) => {
      if (fundFilter !== "ALL" && row.fundKey !== fundFilter) return false;
      if (channelFilter !== "ALL" && row.channel !== channelFilter) return false;
      if (!q) return true;
      return (
        row.receiptNo.toLowerCase().includes(q) ||
        row.partyNameBn.toLowerCase().includes(q) ||
        row.fundLabelBn.toLowerCase().includes(q)
      );
    });
  }, [rows, fundFilter, channelFilter, searchQuery]);

  function handleKhorakiRecorded(
    newRow: UnifiedLedgerRowDto,
    amountBdt: number
  ) {
    setRows((prev) => [newRow, ...prev]);
    setTotals((prev) => {
      const nextPaidCount = Math.min(
        prev.totalStudentsCount || prev.paidStudentCount + 1,
        prev.paidStudentCount + 1
      );
      const nextRate =
        prev.totalStudentsCount > 0
          ? Number(((nextPaidCount / prev.totalStudentsCount) * 100).toFixed(1))
          : 100;
      return {
        ...prev,
        khorakiCollectedBdt: prev.khorakiCollectedBdt + amountBdt,
        khorakiVerifiedCount: prev.khorakiVerifiedCount + 1,
        paidStudentCount: nextPaidCount,
        khorakiCollectionRatePct: nextRate,
      };
    });
    setToastMsg(
      `খোরাকি রসিদ ${newRow.receiptNo} সফলভাবে সংরক্ষিত ও অভিভাবককে SMS পাঠানো হয়েছে।`
    );
  }

  return (
    <div className="space-y-6">
      {/* Action Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white px-5 py-4 shadow-sm">
        <div>
          <p className="text-xs font-semibold text-[#8A691B]">
            শতভাগ শরয়ি তহবিল পৃথকীকরণ • Shariah Fund Isolation Active
          </p>
          <p className="mt-0.5 text-xs text-[#4B5563]">
            লিল্লাহ, যাকাত (তামলীক), মসজিদ নির্মাণ ও ছাত্র খোরাকি হিসাব সম্পূর্ণ পৃথক লেজারে সংরক্ষিত।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B4631] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#073323]"
          >
            <Plus className="h-4 w-4 text-[#C59B38]" aria-hidden="true" />
            <span>খোরাকি এন্ট্রি (Record Khoraki)</span>
          </button>

          <a
            href="/api/donation/audit-report"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#C59B38] px-4 py-2 text-xs sm:text-sm font-semibold text-[#073323] hover:bg-[#B0882C]"
          >
            <FileDown className="h-4 w-4" aria-hidden="true" />
            <span>বার্ষিক অডিট রিপোর্ট (Export Audit PDF) ↓</span>
          </a>
        </div>
      </div>

      {toastMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#0B4631]/25 bg-[#EAF4EF] px-4 py-3 text-xs sm:text-sm font-medium text-[#0B4631]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 4 Strictly Segregated Shariah KPI Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#E5E7EB] border-t-4 border-t-[#C59B38] bg-white p-5 shadow-sm">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#FDF8E8] text-[#C59B38]">
            <Wallet className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-xs font-medium text-[#4B5563]">
            লিল্লাহ বোর্ডিং ফান্ড • Lillah Boarding
          </p>
          <p className="mt-1 font-ui text-2xl font-bold text-[#0B4631]">
            ৳ {toBanglaDigits(totals.lillahBoardingBdt)}
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280]">
            এতিম ও দুস্থ ছাত্র বোর্ডিং ({toBanglaDigits(totals.byFundCounts.LILLAH_BOARDING)}টি রসিদ)
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] border-t-4 border-t-[#0B4631] bg-white p-5 shadow-sm">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#FDF8E8] text-[#8A691B]">
            <Scale className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-xs font-medium text-[#4B5563]">
            যাকাত ও ফিতরা — শরয়ি তামলীক • Zakat Tamlik
          </p>
          <p className="mt-1 font-ui text-2xl font-bold text-[#0B4631]">
            ৳ {toBanglaDigits(totals.zakatTamlikBdt)}
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#8A691B]">
            ১০০% শরয়ি তামলীক • {toBanglaDigits(totals.byFundCounts.ZAKAT_FITRAH_TAMLIK)}টি যাচাইকৃত রসিদ
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] border-t-4 border-t-[#C59B38] bg-white p-5 shadow-sm">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF4EF] text-[#0B4631]">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-xs font-medium text-[#4B5563]">
            মসজিদ ও নির্মাণ তহবিল • Construction
          </p>
          <p className="mt-1 font-ui text-2xl font-bold text-[#1F2937]">
            ৳ {toBanglaDigits(totals.mosqueConstructionBdt)}
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280]">
            সাধারণ সদকা পৃথক খাত: ৳ {toBanglaDigits(totals.generalSadaqahBdt)}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] border-t-4 border-t-[#0B4631] bg-white p-5 shadow-sm">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF4EF] text-[#0B4631]">
            <HandCoins className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-xs font-medium text-[#4B5563]">
            মাসিক ছাত্র খোরাকি আদায় • Khoraki Paid
          </p>
          <p className="mt-1 font-ui text-2xl font-bold text-[#0B4631]">
            {toBanglaDigits(totals.khorakiCollectionRatePct)}%
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280]">
            {toBanglaDigits(totals.paidStudentCount)} /{" "}
            {toBanglaDigits(totals.totalStudentsCount)} জন ছাত্র • ৳{" "}
            {toBanglaDigits(totals.khorakiCollectedBdt)}
          </p>
        </div>
      </div>

      {/* Unified Filterable Shariah Ledger Table */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0B4631]">
              ভেরিফায়েড অনুদান ও খোরাকি লেজার • Verified Donations &amp; Khoraki Payments
            </h2>
            <p className="text-xs text-[#4B5563]">
              স্বয়ংক্রিয় গেটওয়ে রিকনসিলিয়েশন ও রিয়েল-টাইম শরয়ি খতিয়ান ({toBanglaDigits(filteredRows.length)}টি এন্ট্রি)
            </p>
          </div>
        </div>

        {/* Filters Toolbar */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="ledger-fund-filter" className="sr-only">
              তহবিল ফিল্টার
            </label>
            <select
              id="ledger-fund-filter"
              value={fundFilter}
              onChange={(e) => setFundFilter(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2] px-3 text-xs sm:text-sm font-medium text-[#1F2937] focus:border-[#0B4631] focus:outline-none"
            >
              <option value="ALL">তহবিলের ধরন: সকল তহবিল</option>
              <option value="LILLAH_BOARDING">লিল্লাহ বোর্ডিং তহবিল</option>
              <option value="ZAKAT_FITRAH_TAMLIK">
                যাকাত ও ফিতরা (শরয়ি তামলীক)
              </option>
              <option value="MOSQUE_CONSTRUCTION">মসজিদ ও নির্মাণ তহবিল</option>
              <option value="GENERAL_SADAQAH">সাধারণ সদকা ও কল্যাণ</option>
              <option value="STUDENT_KHORAKI">ছাত্র খোরাকি তহবিল</option>
            </select>
          </div>

          <div>
            <label htmlFor="ledger-channel-filter" className="sr-only">
              পেমেন্ট চ্যানেল ফিল্টার
            </label>
            <select
              id="ledger-channel-filter"
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2] px-3 text-xs sm:text-sm font-medium text-[#1F2937] focus:border-[#0B4631] focus:outline-none"
            >
              <option value="ALL">পেমেন্ট চ্যানেল: সকল গেটওয়ে</option>
              <option value="BKASH">bKash (বিকাশ)</option>
              <option value="NAGAD">Nagad (নগদ)</option>
              <option value="ROCKET">Rocket (রকেট)</option>
              <option value="SSLCOMMERZ_CARD">SSLCommerz / Card</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CASH_OFFICE">Cash Office</option>
            </select>
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
              aria-hidden="true"
            />
            <label htmlFor="ledger-search-input" className="sr-only">
              রসিদ বা দাতা খুঁজুন
            </label>
            <input
              id="ledger-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="রসিদ, দাতা বা শিক্ষার্থীর নাম খুঁজুন..."
              className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white pl-9 pr-3 text-xs sm:text-sm text-[#1F2937] focus:border-[#0B4631] focus:outline-none"
            />
          </div>
        </div>

        {/* Table */}
        <div className="mt-4 overflow-x-auto rounded-lg border border-[#E5E7EB]">
          {filteredRows.length === 0 ? (
            <p className="bg-[#F8F7F2] px-4 py-8 text-center text-xs sm:text-sm text-[#4B5563]">
              নির্বাচিত ফিল্টারে কোনো লেজার এন্ট্রি পাওয়া যায়নি।
            </p>
          ) : (
            <table className="w-full min-w-[780px] text-left text-xs sm:text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F8F7F2] text-[#4B5563]">
                <tr>
                  <th className="px-3.5 py-3 font-semibold">রসিদ নম্বর</th>
                  <th className="px-3.5 py-3 font-semibold">
                    দাতা / শিক্ষার্থীর নাম
                  </th>
                  <th className="px-3.5 py-3 font-semibold">শরয়ি তহবিল</th>
                  <th className="px-3.5 py-3 font-semibold">পেমেন্ট চ্যানেল</th>
                  <th className="px-3.5 py-3 font-semibold">পরিমাণ</th>
                  <th className="px-3.5 py-3 font-semibold">স্ট্যাটাস</th>
                  <th className="px-3.5 py-3 text-right font-semibold">
                    অ্যাকশন
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filteredRows.map((row) => (
                  <tr key={`${row.entryType}-${row.id}`} className="hover:bg-[#F8F7F2]/60">
                    <td className="px-3.5 py-3 font-ui text-xs font-semibold text-[#1F2937]">
                      {row.receiptNo}
                    </td>
                    <td className="px-3.5 py-3">
                      <p className="font-medium text-[#1F2937]">
                        {row.partyNameBn}
                      </p>
                      {row.billingMonth && (
                        <p className="text-[11px] text-[#4B5563]">
                          মাস: {row.billingMonth}
                        </p>
                      )}
                    </td>
                    <td className="px-3.5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${row.fundBadgeClasses}`}
                      >
                        {row.fundLabelBn}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 font-ui text-xs text-[#4B5563]">
                      {row.channelLabelEn}
                    </td>
                    <td className="px-3.5 py-3 font-ui font-bold text-[#0B4631]">
                      ৳ {toBanglaDigits(row.amountBdt)}
                    </td>
                    <td className="px-3.5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 font-ui text-[11px] font-semibold ${
                          row.isVerified
                            ? "bg-[#EAF4EF] text-[#0B4631]"
                            : "bg-[#FDF8E8] text-[#8A691B]"
                        }`}
                      >
                        {row.statusLabelEn}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-right">
                      {row.pdfUrl ? (
                        <a
                          href={row.pdfUrl}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#0B4631]/25 px-2.5 py-1 text-xs font-semibold text-[#0B4631] hover:bg-[#EAF4EF]"
                        >
                          <span>রসিদ PDF ↓</span>
                        </a>
                      ) : (
                        <span className="text-xs text-[#9CA3AF]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <KhorakiEntryModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        students={students}
        defaultBillingMonth={defaultBillingMonth}
        onRecorded={handleKhorakiRecorded}
      />
    </div>
  );
}
