import React from "react";
import { HIJRI_ACADEMIC_CALENDAR } from "@/lib/data/academic-content";

export function HijriAcademicCalendar() {
  return (
    <section
      aria-labelledby="hijri-calendar-heading"
      className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 md:py-8"
    >
      <div className="mb-6 text-center md:text-left">
        <h2
          id="hijri-calendar-heading"
          className="text-xl sm:text-2xl font-bold text-[#1F2937]"
        >
          হিজরি শিক্ষাবর্ষ ও একাডেমিক ক্যালেন্ডার
        </h2>
        <p className="mt-1 font-ui text-sm font-medium text-[#4B5563]">
          Hijri Academic Calendar (শাওয়াল – শাবান)
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-6 shadow-sm md:p-8">
        {/* Desktop (>= 768px): Horizontal 5-step timeline with gold connector line */}
        <div className="hidden md:block relative">
          <div
            aria-hidden="true"
            className="absolute left-[10%] right-[10%] top-[19px] h-[2px] bg-[#C59B38]/75"
          />
          <ol className="relative z-10 grid grid-cols-5 gap-4">
            {HIJRI_ACADEMIC_CALENDAR.map((step) => (
              <li key={step.stepNumberBn} className="text-center px-1">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#C59B38] bg-[#0B4631] text-sm font-bold text-[#FDF8E8] shadow-xs">
                  {step.stepNumberBn}
                </div>
                <h3 className="mt-3 text-sm font-bold text-[#1F2937]">
                  {step.titleBn}
                </h3>
                <p className="mt-1 inline-block rounded-full bg-[#FDF8E8] border border-[#C59B38]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#8A691B]">
                  {step.periodBn}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4B5563]">
                  {step.descriptionBn}
                </p>
              </li>
            ))}
          </ol>
        </div>

        {/* Mobile (< 768px): Clean vertical stepped timeline */}
        <div className="md:hidden relative">
          <div
            aria-hidden="true"
            className="absolute left-[19px] top-3 bottom-3 w-[2px] bg-[#C59B38]/70"
          />
          <ol className="relative z-10 space-y-5">
            {HIJRI_ACADEMIC_CALENDAR.map((step) => (
              <li key={step.stepNumberBn} className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#C59B38] bg-[#0B4631] text-sm font-bold text-[#FDF8E8] shadow-xs">
                  {step.stepNumberBn}
                </div>
                <div className="pt-0.5 min-w-0">
                  <h3 className="text-sm font-bold text-[#1F2937]">
                    {step.titleBn}
                  </h3>
                  <p className="mt-1 inline-block rounded-full bg-[#FDF8E8] border border-[#C59B38]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#8A691B]">
                    {step.periodBn}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">
                    {step.descriptionBn}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
