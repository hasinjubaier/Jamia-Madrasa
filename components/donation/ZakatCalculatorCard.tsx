"use client";

import React, { useMemo, useState } from "react";
import { ArrowRight, Calculator } from "lucide-react";
import {
  calculateZakat,
  formatBdtNumberBn,
  NISAB_THRESHOLD_BDT,
} from "@/lib/zakat";

interface ZakatCalculatorCardProps {
  onApplyZakat: (payableZakatBdt: number) => void;
}

export function ZakatCalculatorCard({
  onApplyZakat,
}: ZakatCalculatorCardProps) {
  const [cashAndBank, setCashAndBank] = useState<string>("400000");
  const [goldAndSilver, setGoldAndSilver] = useState<string>("100000");
  const [businessAssets, setBusinessAssets] = useState<string>("50000");
  const [debts, setDebts] = useState<string>("50000");

  const result = useMemo(
    () =>
      calculateZakat({
        cashAndBank: Number(cashAndBank),
        goldAndSilver: Number(goldAndSilver),
        businessAssets: Number(businessAssets),
        debts: Number(debts),
      }),
    [cashAndBank, goldAndSilver, businessAssets, debts]
  );

  const fields = [
    {
      id: "zakat-cash",
      label: "নগদ ও ব্যাংক জমা / Cash & Bank",
      value: cashAndBank,
      setter: setCashAndBank,
    },
    {
      id: "zakat-gold",
      label: "স্বর্ণ ও রৌপ্য / Gold & Silver",
      value: goldAndSilver,
      setter: setGoldAndSilver,
    },
    {
      id: "zakat-business",
      label: "ব্যবসায়িক সম্পদ / Business Assets",
      value: businessAssets,
      setter: setBusinessAssets,
    },
    {
      id: "zakat-debts",
      label: "ঋণ ও দায় (-) / Debts & Liabilities",
      value: debts,
      setter: setDebts,
    },
  ];

  return (
    <div className="rounded-xl border border-[#E5E7EB] border-t-4 border-t-[#C59B38] bg-[#FFFFFF] p-6 shadow-sm">
      <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E5E7EB]">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#1F2937]">
            সহজ যাকাত ক্যালকুলেটর
          </h2>
          <p className="font-ui text-xs text-[#4B5563]">
            Quick Zakat Calculator (2.5%)
          </p>
        </div>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FDF8E8] text-[#C59B38]">
          <Calculator className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>

      <p className="mt-3 text-[11px] text-[#4B5563]">
        নিসাব সীমা (৫২.৫ তোলা রৌপ্য):{" "}
        <strong className="text-[#0B4631]">
          ৳ {formatBdtNumberBn(NISAB_THRESHOLD_BDT)}
        </strong>
      </p>

      <div className="mt-3.5 space-y-3">
        {fields.map((field) => (
          <div
            key={field.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
          >
            <label
              htmlFor={field.id}
              className="text-xs font-medium text-[#1F2937]"
            >
              {field.label}
            </label>
            <div className="relative sm:w-36 shrink-0">
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#0B4631]">
                ৳
              </span>
              <input
                id={field.id}
                type="number"
                min={0}
                value={field.value}
                onChange={(e) => field.setter(e.target.value)}
                className="w-full min-h-[40px] rounded-lg border border-[#E5E7EB] bg-[#F8F7F2] pl-7 pr-2.5 text-right font-ui text-xs sm:text-sm font-semibold text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B4631]/20"
              />
            </div>
          </div>
        ))}
      </div>

      {/* Live Output Box */}
      <div className="mt-4 rounded-xl border border-[#C59B38]/40 bg-[#FDF8E8] p-3.5 space-y-1.5">
        <div className="flex items-center justify-between text-xs text-[#4B5563]">
          <span>নিট যাকাতযোগ্য সম্পদ:</span>
          <span className="font-semibold text-[#1F2937]">
            ৳ {formatBdtNumberBn(result.netZakatableWealth)}
          </span>
        </div>
        <div className="flex items-center justify-between text-sm font-bold text-[#0B4631]">
          <span>প্রদেয় যাকাত (২.৫%):</span>
          <span className="text-base">
            ৳ {formatBdtNumberBn(result.payableZakatBdt)}
          </span>
        </div>
        {!result.isEligible && result.netZakatableWealth > 0 && (
          <p className="text-[11px] text-[#8A691B] pt-1">
            নিট সম্পদ নিসাব সীমার (৳ {formatBdtNumberBn(NISAB_THRESHOLD_BDT)}) নিচে
            হওয়ায় যাকাত ফরয নয়।
          </p>
        )}
      </div>

      <button
        type="button"
        disabled={result.payableZakatBdt <= 0}
        onClick={() => onApplyZakat(result.payableZakatBdt)}
        className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B4631] hover:bg-[#073323] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
      >
        <span>যাকাত হিসেবে অনুদান দিন</span>
        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
      </button>
    </div>
  );
}
