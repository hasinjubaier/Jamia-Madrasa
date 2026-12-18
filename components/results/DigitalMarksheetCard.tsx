"use client";

import React from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  CheckCircle2,
  Download,
  FileText,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { toBanglaDigits } from "@/lib/hijri";
import type { GuardianLookupResponseDto } from "@/lib/results/serializer";

interface DigitalMarksheetCardProps {
  data: GuardianLookupResponseDto;
}

function ScannableMarksheetQr({ value }: { value: string }) {
  const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
  const size = qr.modules.size;
  const cells: React.ReactNode[] = [];

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (qr.modules.get(row, col)) {
        cells.push(
          <rect
            key={`${row}-${col}`}
            x={col}
            y={row}
            width={1}
            height={1}
            fill="#0B4631"
          />
        );
      }
    }
  }

  return (
    <svg
      viewBox={`-2 -2 ${size + 4} ${size + 4}`}
      role="img"
      aria-label={`QR verification code for ${value}`}
      className="h-14 w-14 shrink-0 rounded-md border border-[#E5E7EB] bg-white p-0.5"
    >
      <rect x={-2} y={-2} width={size + 4} height={size + 4} fill="#FFFFFF" />
      {cells}
    </svg>
  );
}

export function DigitalMarksheetCard({ data }: DigitalMarksheetCardProps) {
  const { examResult, student } = data;

  return (
    <div>
      {/* Card Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-3 print:border-b-2 print:border-[#0B4631]">
        <div className="flex items-center gap-2">
          <span className="print:hidden flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF4EF] text-[#0B4631]">
            <FileText className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#1F2937]">
              ডিজিটাল মার্কশিট ও এসএমএস অ্যালার্ট •{" "}
              <span className="font-ui text-sm font-semibold text-[#0B4631]">
                Digital Marksheet &amp; SMS Log
              </span>
            </h2>
            {examResult && (
              <p className="text-xs text-[#4B5563]">
                {examResult.examTerm} •{" "}
                <span className="font-ui">{examResult.hijriYear}</span>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Print-Only Formal Jamia Madrasa Banner */}
      <div className="hidden print:block mb-4 rounded-xl border-2 border-[#0B4631] p-4 text-center">
        <p className="text-lg font-bold text-[#0B4631]">
          জামিয়া মাদ্রাসা • JAMIA MADRASA
        </p>
        <p className="text-xs text-[#4B5563]">
          হাটহাজারী, চট্টগ্রাম, বাংলাদেশ • ঐতিহ্যবাহী দ্বীনি শিক্ষাপ্রতিষ্ঠান
        </p>
        <p className="mt-2 text-sm font-bold text-[#1F2937]">
          OFFICIAL DIGITAL MARKSHEET • প্রাতিষ্ঠানিক পরীক্ষার নম্বরপত্র
        </p>
        <p className="mt-1 text-xs text-[#4B5563]">
          শিক্ষার্থী: {student.nameBn} ({student.nameEn}) | রোল: {student.rollNumber} | বিভাগ:{" "}
          {student.department.nameBn}
        </p>
      </div>

      {!examResult ? (
        <div className="mb-5 rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8F7F2] px-4 py-7 text-center">
          <p className="text-sm font-semibold text-[#1F2937]">
            নির্বাচিত পরীক্ষার টার্মে কোনো প্রকাশিত মার্কশিট পাওয়া যায়নি
          </p>
          <p className="mt-1 text-xs text-[#4B5563]">
            অন্য পরীক্ষার টার্ম নির্বাচন করুন অথবা পরবর্তী ফলাফল প্রকাশের জন্য অপেক্ষা করুন।
          </p>
        </div>
      ) : (
        <div className="mb-5">
          {/* Desktop / Tablet Structured Table (Zero horizontal overflow on >=640px) */}
          <div className="hidden sm:block overflow-x-auto rounded-xl border border-[#E5E7EB]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#EAF4EF] text-[#0B4631]">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">
                    বিষয় (<span className="font-ui">Subject</span>)
                  </th>
                  <th className="px-3 py-2.5 text-center font-semibold">
                    পূর্ণ নম্বর
                  </th>
                  <th className="px-3 py-2.5 text-center font-semibold">
                    প্রাপ্ত নম্বর
                  </th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">
                    গ্রেড (<span className="font-ui">Grade</span>)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] bg-white">
                {examResult.marksheet.subjects.map((subj, idx) => (
                  <tr
                    key={`${subj.subject}-${idx}`}
                    className="hover:bg-[#F8F7F2]/70"
                  >
                    <td className="px-3.5 py-2.5 font-medium text-[#1F2937]">
                      {subj.subject}
                    </td>
                    <td className="px-3 py-2.5 text-center text-[#4B5563]">
                      {toBanglaDigits(subj.max)}
                    </td>
                    <td className="px-3 py-2.5 text-center font-bold text-[#1F2937]">
                      {toBanglaDigits(subj.obtained)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          subj.grade.passed
                            ? "bg-[#EAF4EF] text-[#0B4631]"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {subj.grade.fullLabelBn}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Marksheet Rows (<640px — Zero horizontal scroll at 360px) */}
          <div className="sm:hidden space-y-2 rounded-xl border border-[#E5E7EB] bg-white p-3">
            {examResult.marksheet.subjects.map((subj, idx) => (
              <div
                key={`mobile-${subj.subject}-${idx}`}
                className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] pb-2 last:border-b-0 last:pb-0 text-xs"
              >
                <span className="font-medium text-[#1F2937]">{subj.subject}</span>
                <span className="shrink-0 font-semibold text-[#0B4631]">
                  {toBanglaDigits(subj.obtained)}/{toBanglaDigits(subj.max)} (
                  {subj.grade.labelBn})
                </span>
              </div>
            ))}
          </div>

          {/* Emerald Summary Strip */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0B4631]/20 bg-[#EAF4EF] px-4 py-3 text-xs sm:text-sm font-bold text-[#0B4631]">
            <span>
              মোট নম্বর: {toBanglaDigits(examResult.marksheet.totalObtained)}/
              {toBanglaDigits(examResult.marksheet.totalMax)} (Total:{" "}
              <span className="font-ui">
                {examResult.marksheet.totalObtained}/{examResult.marksheet.totalMax}
              </span>
              ) • {examResult.marksheet.overallGrade.fullLabelBn}
            </span>
            <span className="rounded-full bg-white/80 px-3 py-0.5 text-xs font-bold text-[#0B4631]">
              মেধা স্থান: {examResult.meritOrdinalBn}{" "}
              <span className="font-ui">(Merit: {examResult.meritOrdinalEn})</span>
            </span>
          </div>

          {/* Verification QR + Download PDF + Print Actions */}
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-[#E5E7EB] bg-[#F8F7F2] p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <Link
              href={`/results/verify/${examResult.verificationHash}`}
              className="group flex min-h-[44px] items-center gap-3 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
            >
              <ScannableMarksheetQr
                value={`/results/verify/${examResult.verificationHash}`}
              />
              <div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0B4631] group-hover:underline">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>QR যাচাইকৃত • Verified</span>
                </span>
                <p className="mt-0.5 font-ui text-[11px] text-[#4B5563]">
                  Click or scan to verify online
                </p>
              </div>
            </Link>

            <div className="print:hidden flex flex-wrap items-center gap-2">
              <a
                href={`/api/results/marksheet/${examResult.verificationHash}/pdf`}
                download
                className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-lg bg-[#0B4631] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#073323] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>ভেরিফায়েড মার্কশিট ডাউনলোড (PDF) →</span>
              </a>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#0B4631] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B4631] transition-colors hover:bg-[#EAF4EF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
              >
                <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>প্রিন্ট করুন</span>
              </button>
            </div>
          </div>

          {/* Print-only footer verification & seal */}
          <div className="hidden print:flex mt-6 items-center justify-between border-t border-[#E5E7EB] pt-4 text-xs text-[#4B5563]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B4631]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Verification Hash: {examResult.verificationHash}</span>
            </span>
            <span className="font-bold text-[#1F2937]">
              নাযেমে তালীমাত — জামিয়া মাদ্রাসা
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
