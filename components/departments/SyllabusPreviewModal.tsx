"use client";

import React, { useEffect } from "react";
import { ArrowRight, BookOpenCheck, Download, Printer, X } from "lucide-react";
import type { AcademicDepartmentItem } from "@/lib/data/academic-content";

interface SyllabusPreviewModalProps {
  department: AcademicDepartmentItem | null;
  onClose: () => void;
}

export function SyllabusPreviewModal({
  department,
  onClose,
}: SyllabusPreviewModalProps) {
  useEffect(() => {
    if (!department) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [department, onClose]);

  if (!department) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="syllabus-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#073323]/65 backdrop-blur-xs"
        onClick={onClose}
      />

      {/* Modal Panel */}
      <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 bg-[#0B4631] px-5 py-4 text-white sm:px-6 border-b-2 border-[#C59B38]">
          <div>
            <span className="inline-flex items-center rounded-full border border-[#C59B38]/60 bg-[#073323]/70 px-3 py-0.5 text-[11px] font-medium text-[#FDF8E8]">
              {department.durationLabel}
            </span>
            <h3
              id="syllabus-modal-title"
              className="mt-2 font-ui text-lg sm:text-xl font-bold text-white"
            >
              {department.titleEn}{" "}
              <span className="font-sans font-semibold text-[#F5D78E]">
                ({department.titleBn})
              </span>
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close syllabus preview"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Curriculum Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-[#F8F7F2]">
          <div className="rounded-xl border border-[#0B4631]/15 bg-[#EAF4EF] px-4 py-3 text-xs sm:text-[13px] font-medium text-[#0B4631]">
            <p>{department.boardAlignmentBn}</p>
            <p className="font-ui text-[11px] text-[#073323]/80 mt-0.5">
              {department.boardAlignmentEn}
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-4 space-y-2">
            <p className="text-sm leading-relaxed text-[#1F2937]">
              {department.descriptionBn}
            </p>
            <p className="font-ui text-xs leading-relaxed text-[#4B5563]">
              {department.descriptionEn}
            </p>
          </div>

          <div>
            <h4 className="flex items-center gap-2 text-sm font-bold text-[#1F2937] mb-3">
              <BookOpenCheck className="h-4 w-4 text-[#C59B38]" aria-hidden="true" />
              <span>পাঠ্যবিষয় ও কিতাবের তালিকা (Curriculum &amp; Kitabs)</span>
            </h4>
            <div className="space-y-3">
              {department.curriculumSubjects.map((subject, index) => (
                <div
                  key={subject.nameEn}
                  className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-4 shadow-2xs"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-bold text-[#0B4631]">
                      {index + 1}. {subject.nameBn}
                    </p>
                    <span className="font-ui text-[11px] font-semibold text-[#8A691B] bg-[#FDF8E8] px-2 py-0.5 rounded">
                      {subject.nameEn}
                    </span>
                  </div>
                  <p className="mt-1.5 font-ui text-xs leading-relaxed text-[#4B5563]">
                    {subject.kitabsOrFocus}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-[#E5E7EB] bg-[#FFFFFF] px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F8F7F2] hover:bg-[#EAF4EF] px-4 py-2 font-ui text-xs font-semibold text-[#1F2937] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
          >
            <Printer className="h-4 w-4 text-[#0B4631]" aria-hidden="true" />
            <span>প্রিন্ট / সেভ করুন (Print)</span>
          </button>

          <a
            href={department.syllabusPdfUrl}
            download
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0B4631] hover:bg-[#073323] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#F5D78E] shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>নেসাব ডাউনলোড (PDF)</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
