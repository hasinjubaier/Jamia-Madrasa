"use client";

import React, { useState } from "react";
import { ArrowRight, Loader2, Search } from "lucide-react";

export interface DepartmentOption {
  slug: string;
  nameBn: string;
  nameEn: string;
}

export interface DemoRollChip {
  roll: string;
  labelBn: string;
  departmentSlug?: string;
}

interface GuardianSearchCardProps {
  departments: DepartmentOption[];
  terms: string[];
  selectedRoll: string;
  selectedDepartment: string;
  selectedTerm: string;
  isLoading: boolean;
  validationError: string | null;
  demoRolls: DemoRollChip[];
  onSearch: (params: { roll: string; department: string; term: string }) => void;
}

export function GuardianSearchCard({
  departments,
  terms,
  selectedRoll,
  selectedDepartment,
  selectedTerm,
  isLoading,
  validationError,
  demoRolls,
  onSearch,
}: GuardianSearchCardProps) {
  const [rollInput, setRollInput] = useState(selectedRoll);
  const [departmentInput, setDepartmentInput] = useState(selectedDepartment);
  const [termInput, setTermInput] = useState(selectedTerm);

  const [prevPropsKey, setPrevPropsKey] = useState(
    `${selectedRoll}|${selectedDepartment}|${selectedTerm}`
  );
  const nextPropsKey = `${selectedRoll}|${selectedDepartment}|${selectedTerm}`;
  if (nextPropsKey !== prevPropsKey) {
    setPrevPropsKey(nextPropsKey);
    setRollInput(selectedRoll);
    setDepartmentInput(selectedDepartment);
    setTermInput(selectedTerm);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSearch({
      roll: rollInput.trim(),
      department: departmentInput,
      term: termInput,
    });
  }

  function handleQuickDemo(chip: DemoRollChip) {
    const nextDept = chip.departmentSlug ?? "";
    setRollInput(chip.roll);
    setDepartmentInput(nextDept);
    setTermInput("");
    onSearch({
      roll: chip.roll,
      department: nextDept,
      term: "",
    });
  }

  return (
    <section
      aria-label="Guardian Result Search Portal"
      className="print:hidden relative z-10 mx-auto -mt-8 sm:-mt-12 md:-mt-14 max-w-5xl px-4 sm:px-6"
    >
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-md">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-3">
          <div className="flex items-center gap-2 text-[#0B4631]">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF4EF] text-[#0B4631]">
              <Search className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="text-base sm:text-lg font-bold text-[#1F2937]">
              অভিভাবক অনুসন্ধান পোর্টাল •{" "}
              <span className="font-ui text-sm sm:text-base font-semibold text-[#0B4631]">
                Guardian Search Portal
              </span>
            </h2>
          </div>
          <p className="font-ui text-xs text-[#4B5563]">
            Select Term, Department &amp; Roll Number
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-3.5 md:grid-cols-12 md:items-end"
          noValidate
        >
          {/* Exam Term Select */}
          <div className="md:col-span-3">
            <label
              htmlFor="results-term-select"
              className="mb-1.5 block text-xs font-semibold text-[#4B5563]"
            >
              পরীক্ষার টার্ম / <span className="font-ui">Exam Term</span>
            </label>
            <select
              id="results-term-select"
              value={termInput}
              onChange={(e) => setTermInput(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm font-medium text-[#1F2937] focus:border-[#0B4631] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
            >
              <option value="">সকল টার্ম (All Terms)</option>
              {terms.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {/* Department Select */}
          <div className="md:col-span-3">
            <label
              htmlFor="results-department-select"
              className="mb-1.5 block text-xs font-semibold text-[#4B5563]"
            >
              বিভাগ / <span className="font-ui">Department</span>
            </label>
            <select
              id="results-department-select"
              value={departmentInput}
              onChange={(e) => setDepartmentInput(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm font-medium text-[#1F2937] focus:border-[#0B4631] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
            >
              <option value="">সকল বিভাগ (All Departments)</option>
              {departments.map((dept) => (
                <option key={dept.slug} value={dept.slug}>
                  {dept.nameBn} ({dept.nameEn})
                </option>
              ))}
            </select>
          </div>

          {/* Roll Number Input */}
          <div className="md:col-span-3">
            <label
              htmlFor="results-roll-input"
              className="mb-1.5 block text-xs font-semibold text-[#4B5563]"
            >
              রোল নম্বর / <span className="font-ui">Roll Number *</span>
            </label>
            <input
              id="results-roll-input"
              type="text"
              value={rollInput}
              onChange={(e) => setRollInput(e.target.value)}
              placeholder="e.g. JM-HIFZ-101"
              autoComplete="off"
              className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2 font-ui text-sm font-semibold text-[#1F2937] placeholder:font-normal placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
            />
          </div>

          {/* Primary Search Button */}
          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B4631] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#073323] disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>অনুসন্ধান চলছে...</span>
                </>
              ) : (
                <>
                  <span>ফলাফল ও অগ্রগতি দেখুন</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </form>

        {validationError && (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700"
          >
            {validationError}
          </p>
        )}

        {/* Quick Demo Lookup Pills */}
        {demoRolls.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E5E7EB] pt-3">
            <span className="text-xs font-medium text-[#4B5563]">
              দ্রুত পরীক্ষা করুন (<span className="font-ui">Quick Sample</span>):
            </span>
            {demoRolls.map((chip) => {
              const isActive =
                rollInput.trim().toUpperCase() === chip.roll.toUpperCase();
              return (
                <button
                  key={chip.roll}
                  type="button"
                  onClick={() => handleQuickDemo(chip)}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38] ${
                    isActive
                      ? "border-[#0B4631] bg-[#EAF4EF] text-[#0B4631]"
                      : "border-[#E5E7EB] bg-[#F8F7F2] text-[#4B5563] hover:border-[#0B4631]/40 hover:text-[#0B4631]"
                  }`}
                >
                  <span className="font-ui font-bold">{chip.roll}</span>
                  <span>• {chip.labelBn}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
