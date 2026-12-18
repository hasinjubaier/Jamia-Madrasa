"use client";

import React, { useState } from "react";
import { AlertCircle, Search } from "lucide-react";
import { validateRollNumber } from "@/lib/validation/results";
import type { GuardianLookupResponseDto } from "@/lib/results/serializer";
import {
  type DemoRollChip,
  type DepartmentOption,
  GuardianSearchCard,
} from "@/components/results/GuardianSearchCard";
import { HifzProgressCard } from "@/components/results/HifzProgressCard";
import { DigitalMarksheetCard } from "@/components/results/DigitalMarksheetCard";
import { GuardianSmsLogCard } from "@/components/results/GuardianSmsLogCard";

interface ResultsPortalClientProps {
  departments: DepartmentOption[];
  terms: string[];
  demoRolls: DemoRollChip[];
  initialRoll: string;
  initialDepartment: string;
  initialTerm: string;
  initialData: GuardianLookupResponseDto | null;
  initialError: string | null;
}

function DashboardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading student results"
      className="mx-auto max-w-6xl px-4 py-8 sm:px-6 grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      <div className="lg:col-span-6 h-96 animate-pulse rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="h-6 w-2/3 rounded bg-[#E5E7EB]" />
        <div className="mt-4 h-24 rounded-xl bg-[#EAF4EF]" />
        <div className="mt-6 space-y-4">
          <div className="h-5 w-full rounded-full bg-[#E5E7EB]" />
          <div className="h-5 w-5/6 rounded-full bg-[#E5E7EB]" />
          <div className="h-5 w-4/5 rounded-full bg-[#E5E7EB]" />
        </div>
      </div>
      <div className="lg:col-span-6 h-96 animate-pulse rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="h-6 w-2/3 rounded bg-[#E5E7EB]" />
        <div className="mt-4 h-44 rounded-xl bg-[#F8F7F2]" />
        <div className="mt-4 h-16 rounded-xl bg-[#EAF4EF]" />
      </div>
    </div>
  );
}

export function ResultsPortalClient({
  departments,
  terms,
  demoRolls,
  initialRoll,
  initialDepartment,
  initialTerm,
  initialData,
  initialError,
}: ResultsPortalClientProps) {
  const [selectedRoll, setSelectedRoll] = useState(initialRoll);
  const [selectedDepartment, setSelectedDepartment] =
    useState(initialDepartment);
  const [selectedTerm, setSelectedTerm] = useState(initialTerm);
  const [portalData, setPortalData] =
    useState<GuardianLookupResponseDto | null>(initialData);
  const [lookupError, setLookupError] = useState<string | null>(initialError);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSearch(params: {
    roll: string;
    department: string;
    term: string;
  }) {
    setValidationError(null);

    const check = validateRollNumber(params.roll);
    if (!check.valid) {
      setValidationError(check.error ?? "সঠিক রোল নম্বর লিখুন।");
      return;
    }

    setSelectedRoll(check.normalized);
    setSelectedDepartment(params.department);
    setSelectedTerm(params.term);
    setIsLoading(true);
    setLookupError(null);

    const qs = new URLSearchParams();
    qs.set("roll", check.normalized);
    if (params.department) qs.set("department", params.department);
    if (params.term) qs.set("term", params.term);

    if (typeof window !== "undefined") {
      const nextUrl = `${window.location.pathname}?${qs.toString()}`;
      window.history.replaceState(null, "", nextUrl);
    }

    try {
      const res = await fetch(`/api/results/lookup?${qs.toString()}`, {
        method: "GET",
        cache: "no-store",
      });
      const json = (await res.json()) as
        | (GuardianLookupResponseDto & { error?: undefined })
        | { error?: string; student?: undefined };

      if (!res.ok || !json.student) {
        setPortalData(null);
        setLookupError(
          ("error" in json && json.error) ||
            "উক্ত রোল নম্বরের কোনো শিক্ষার্থী খুঁজে পাওয়া যায়নি।"
        );
      } else {
        setPortalData(json);
        setLookupError(null);
      }
    } catch {
      setPortalData(null);
      setLookupError(
        "সার্ভারের সাথে সংযোগ স্থাপন করা যাচ্ছে না। অনুগ্রহ করে আবার চেষ্টা করুন।"
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="bg-[#F8F7F2] pb-14 print:bg-white print:pb-0">
      <GuardianSearchCard
        departments={departments}
        terms={terms}
        selectedRoll={selectedRoll}
        selectedDepartment={selectedDepartment}
        selectedTerm={selectedTerm}
        isLoading={isLoading}
        validationError={validationError}
        demoRolls={demoRolls}
        onSearch={handleSearch}
      />

      {isLoading ? (
        <DashboardSkeleton />
      ) : lookupError ? (
        <section className="print:hidden mx-auto max-w-3xl px-4 py-10 sm:px-6">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-7 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FDF8E8] text-[#B0882C]">
              <AlertCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-lg font-bold text-[#1F2937]">
              শিক্ষার্থী খুঁজে পাওয়া যায়নি •{" "}
              <span className="font-ui text-base font-semibold text-[#4B5563]">
                Student Record Not Found
              </span>
            </h3>
            <p className="mt-1.5 text-sm text-[#4B5563]">{lookupError}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() =>
                  handleSearch({
                    roll: "JM-HIFZ-101",
                    department: "",
                    term: "",
                  })
                }
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B4631] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#073323] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>স্যাম্পল রোল দেখুন (JM-HIFZ-101)</span>
              </button>
            </div>
          </div>
        </section>
      ) : portalData ? (
        <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 print:max-w-none print:px-0 print:pt-0">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 print:block">
            <div className="lg:col-span-6 print:hidden">
              <HifzProgressCard data={portalData} />
            </div>

            <div className="lg:col-span-6 print:w-full">
              <section
                aria-label="Digital Marksheet and Guardian SMS Log"
                className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-sm space-y-5 print:border-0 print:shadow-none print:p-0"
              >
                <DigitalMarksheetCard data={portalData} />
                <GuardianSmsLogCard
                  alerts={portalData.alerts}
                  maskedGuardianPhone={portalData.maskedGuardianPhone}
                />
              </section>
            </div>
          </div>
        </div>
      ) : (
        <section className="print:hidden mx-auto max-w-3xl px-4 py-12 sm:px-6 text-center">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 shadow-sm">
            <p className="text-base font-bold text-[#1F2937]">
              শিক্ষার্থীর রোল নম্বর লিখে ফলাফল ও দৈনিক হিফজ অগ্রগতি অনুসন্ধান করুন
            </p>
            <p className="mt-1 font-ui text-xs text-[#4B5563]">
              Enter a student roll number above or select a quick sample roll to view live progress.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
