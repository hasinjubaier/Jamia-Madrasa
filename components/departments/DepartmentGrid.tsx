"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Eye,
  Library,
  MoonStar,
  ScrollText,
} from "lucide-react";
import {
  IslamicGeometricOverlay,
  OrnamentalDivider,
} from "@/components/brand/IslamicPattern";
import { SyllabusPreviewModal } from "@/components/departments/SyllabusPreviewModal";
import type {
  AcademicDepartmentItem,
  CanonicalDepartmentSlug,
} from "@/lib/data/academic-content";

interface DepartmentGridProps {
  departments: AcademicDepartmentItem[];
}

const DEPT_ICONS: Record<
  CanonicalDepartmentSlug,
  React.ComponentType<{ className?: string }>
> = {
  noorani: MoonStar,
  hifz: BookOpen,
  kitabkhana: Library,
  takhassus: ScrollText,
};

export function DepartmentGrid({ departments }: DepartmentGridProps) {
  const [selectedDepartment, setSelectedDepartment] =
    useState<AcademicDepartmentItem | null>(null);

  return (
    <section
      aria-labelledby="departments-grid-heading"
      className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-12 pb-10 md:pt-14 md:pb-12"
    >
      {/* Centered Section Header */}
      <div className="text-center">
        <h2
          id="departments-grid-heading"
          className="text-2xl sm:text-3xl font-bold text-[#1F2937]"
        >
          আমাদের শিক্ষা বিভাগসমূহ
        </h2>
        <p className="mt-1 font-ui text-sm font-medium text-[#4B5563]">
          Our Academic Departments &amp; Curriculums
        </p>
        <OrnamentalDivider className="mt-3.5" />
      </div>

      {/* 4-Column Responsive Department Cards */}
      <div className="mt-8 md:mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
        {departments.map((dept) => {
          const Icon = DEPT_ICONS[dept.canonicalSlug];
          return (
            <article
              key={dept.canonicalSlug}
              id={dept.canonicalSlug}
              className="scroll-mt-28 relative overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-5 sm:p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              {/* Faint Islamic geometric watermark */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-4 -top-4 h-24 w-24 text-[#C59B38]"
              >
                <IslamicGeometricOverlay className="opacity-[0.10]" />
              </div>

              <div className="relative z-10">
                {/* Icon & Title */}
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF8E8] border border-[#C59B38]/35 text-[#0B4631]">
                    <Icon className="h-5 w-5 text-[#C59B38]" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-ui text-base sm:text-[17px] font-bold text-[#1F2937] leading-snug">
                      {dept.titleEn}
                    </h3>
                    <p className="text-sm font-semibold text-[#0B4631]">
                      {dept.titleBn}
                    </p>
                  </div>
                </div>

                {/* Duration Pill */}
                <div className="mt-3.5">
                  <span className="inline-flex items-center rounded-full bg-[#EAF4EF] border border-[#0B4631]/15 px-3 py-0.5 text-xs font-semibold text-[#0B4631]">
                    {dept.durationLabel}
                  </span>
                </div>

                {/* Concise Bangla Syllabus Description */}
                <p className="mt-3 text-sm leading-relaxed text-[#4B5563]">
                  {dept.descriptionBn}
                </p>

                {/* Soft Warm-Cream/Gold Topic Chips */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {dept.topicsBn.map((topic) => (
                    <span
                      key={topic}
                      className="inline-flex items-center rounded-md border border-[#C59B38]/30 bg-[#FDF8E8] px-2.5 py-0.5 text-[11px] font-medium text-[#8A691B]"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>

              {/* Pinned Bottom Actions */}
              <div className="relative z-10 mt-6 space-y-2 border-t border-[#E5E7EB] pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedDepartment(dept)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-[#0B4631]/25 bg-[#F8F7F2] hover:bg-[#EAF4EF] px-3 py-2 text-xs font-semibold text-[#0B4631] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>বিস্তারিত নেসাব দেখুন</span>
                </button>

                <a
                  href={dept.syllabusPdfUrl}
                  download
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B4631] hover:bg-[#073323] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#F5D78E] shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
                >
                  <span>নেসাব ডাউনলোড (PDF)</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </article>
          );
        })}
      </div>

      <SyllabusPreviewModal
        department={selectedDepartment}
        onClose={() => setSelectedDepartment(null)}
      />
    </section>
  );
}
