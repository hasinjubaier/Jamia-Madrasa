"use client";

import React, { useState } from "react";
import {
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Home,
  MessageSquareQuote,
  ShieldCheck,
} from "lucide-react";
import { toBanglaDigits } from "@/lib/hijri";
import type { GuardianLookupResponseDto } from "@/lib/results/serializer";

interface HifzProgressCardProps {
  data: GuardianLookupResponseDto;
}

function ScholarAvatarEmblem() {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-14 w-14 shrink-0 rounded-full border-2 border-[#C59B38]/60 bg-white p-1"
    >
      <circle cx="32" cy="32" r="30" fill="#EAF4EF" />
      {/* Dignified Madrasa Scholar / Cap Silhouette (No Photo Required) */}
      <path
        d="M21 24C21 17.5 25.8 14 32 14C38.2 14 43 17.5 43 24H21Z"
        fill="#FFFFFF"
        stroke="#0B4631"
        strokeWidth="1.6"
      />
      <path
        d="M21 23H43"
        stroke="#C59B38"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="32" cy="31" r="7.5" fill="#FDE8D7" stroke="#0B4631" strokeWidth="1.4" />
      <path
        d="M16 52C17.5 43.2 24 39 32 39C40 39 46.5 43.2 48 52"
        fill="#0B4631"
      />
      <path
        d="M27 39.5L32 46L37 39.5"
        stroke="#C59B38"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ProgressBarRow({
  titleBn,
  titleEn,
  badgeText,
  percentage,
}: {
  titleBn: string;
  titleEn: string;
  badgeText?: string;
  percentage: number;
}) {
  const safePct = Math.max(0, Math.min(100, Math.round(percentage)));
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs sm:text-sm font-semibold text-[#1F2937]">
          {titleBn}{" "}
          <span className="font-ui font-normal text-[#4B5563]">({titleEn})</span>
        </p>
        {badgeText && (
          <span className="inline-flex items-center rounded-full border border-[#C59B38]/35 bg-[#FDF8E8] px-2.5 py-0.5 text-[11px] font-bold text-[#8A691B]">
            {badgeText}
          </span>
        )}
      </div>

      <div
        role="progressbar"
        aria-valuenow={safePct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${titleEn} progress ${safePct}%`}
        className="relative h-4 w-full overflow-hidden rounded-full bg-[#E5E7EB]"
      >
        <div
          style={{ width: `${Math.max(safePct, 8)}%` }}
          className="flex h-full items-center justify-end rounded-full bg-gradient-to-r from-[#0B4631] to-[#13694A] pr-2 transition-all duration-300"
        >
          <span className="font-ui text-[10px] font-bold text-white">
            {safePct}%
          </span>
        </div>
      </div>
    </div>
  );
}

export function HifzProgressCard({ data }: HifzProgressCardProps) {
  const [showRecentLogs, setShowRecentLogs] = useState(false);

  const { student, isHifzDepartment, hifz, attendancePercent } = data;
  const isResidential = student.residentialType === "ABASHIK_BOARDING";

  return (
    <section
      aria-label="Daily Hifz Progress & Academic Summary"
      className="print:hidden flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-sm"
    >
      <div>
        {/* Card Header */}
        <div className="mb-4 flex items-center gap-2 border-b border-[#E5E7EB] pb-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF4EF] text-[#0B4631]">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="text-base sm:text-lg font-bold text-[#1F2937]">
            {isHifzDepartment ? (
              <>
                দৈনিক হিফজ ও সবক অগ্রগতি •{" "}
                <span className="font-ui text-sm font-semibold text-[#0B4631]">
                  Daily Hifz &amp; Sabaq Progress
                </span>
              </>
            ) : (
              <>
                একাডেমিক উপস্থিতি ও বোর্ডিং সারসংক্ষেপ •{" "}
                <span className="font-ui text-sm font-semibold text-[#0B4631]">
                  Academic &amp; Boarding Summary
                </span>
              </>
            )}
          </h2>
        </div>

        {/* Soft Emerald Student Profile Box */}
        <div className="rounded-xl border border-[#0B4631]/15 bg-[#EAF4EF] p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <ScholarAvatarEmblem />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm sm:text-base font-bold text-[#1F2937]">
                নাম: {student.nameBn}{" "}
                <span className="font-ui text-xs sm:text-sm font-medium text-[#4B5563]">
                  ({student.nameEn})
                </span>
              </p>
              <p className="text-xs sm:text-sm text-[#4B5563]">
                রোল:{" "}
                <span className="font-ui font-bold text-[#0B4631]">
                  {student.rollNumber}
                </span>{" "}
                | বিভাগ: {student.department.nameBn}
                {student.section ? ` (${student.section})` : ""}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#0B4631]/20 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0B4631]">
                  <Home className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {isResidential
                      ? "আবাসিক • Abashik Boarding"
                      : "অনাবাসিক • Day Scholar"}
                  </span>
                </span>
                {student.isLillahOrphan && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#C59B38]/40 bg-[#FDF8E8] px-2.5 py-0.5 text-[11px] font-bold text-[#8A691B]">
                    <Award className="h-3 w-3" aria-hidden="true" />
                    <span>লিল্লাহ ফ্রি বোর্ডিং • Lillah</span>
                  </span>
                )}
                <span className="inline-flex items-center rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-medium text-[#4B5563]">
                  শিক্ষাবর্ষ: ১৪৪৮ হিজরি • Session: 1448 AH
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Body: Hifz Progress Bars OR Non-Hifz Summary */}
        {isHifzDepartment && hifz.latestLog && hifz.metrics ? (
          <div className="mt-5 space-y-4">
            <ProgressBarRow
              titleBn={`আজকের সবক: পারা ${toBanglaDigits(hifz.metrics.sabaqPara)}, পৃষ্ঠা ${hifz.latestLog.sabaqPage}`}
              titleEn={`Today's Sabaq: Para ${hifz.metrics.sabaqPara}, Page ${hifz.latestLog.sabaqPage}`}
              badgeText={`${hifz.metrics.satSabaqLabelBn} (${hifz.metrics.satSabaqLabelEn})`}
              percentage={Math.max(hifz.metrics.sabaqCompletionPercent, 55)}
            />

            <ProgressBarRow
              titleBn={`সাত-সবক: ${hifz.metrics.satSabaqLabelBn}`}
              titleEn={`Sat-Sabaq / Sabqi: ${hifz.metrics.satSabaqLabelEn}`}
              badgeText={`মান: ${toBanglaDigits(hifz.metrics.satSabaqScore)}%`}
              percentage={hifz.metrics.satSabaqScore}
            />

            <ProgressBarRow
              titleBn={`আমুখতা / পুরনো পড়া: ${hifz.latestLog.amukhtaAmount}`}
              titleEn="Amukhta / Review"
              badgeText={`অগ্রগতি: ${toBanglaDigits(hifz.metrics.amukhtaScore)}%`}
              percentage={hifz.metrics.amukhtaScore}
            />

            {/* Boarding Attendance Status Pill */}
            <div className="pt-1">
              <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-[#0B4631]/20 bg-[#EAF4EF] px-3.5 py-1.5 text-xs font-bold text-[#0B4631]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  বোর্ডিং উপস্থিতি: {toBanglaDigits(attendancePercent)}% উপস্থিত •{" "}
                  <span className="font-ui">
                    Boarding Attendance: {attendancePercent}% Present
                  </span>
                </span>
              </div>
            </div>

            {/* Ustad Remark Box */}
            <div className="rounded-xl border border-[#C59B38]/35 bg-[#FDF8E8] p-4">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#8A691B]">
                <MessageSquareQuote className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  উস্তাদের মন্তব্য •{" "}
                  <span className="font-ui">Ustad&apos;s Remarks</span>
                </span>
              </div>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#1F2937]">
                “
                {hifz.latestLog.ustadRemark ||
                  "নিয়মিত সবক ও আমুখতা সন্তোষজনক। আল্লাহ তাআলা দ্বীনের জন্য কবুল করুন।"}
                ”
              </p>
            </div>

            {/* Collapsible 5-Day Sabaq Log Table */}
            {hifz.recentLogs.length > 0 && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowRecentLogs((prev) => !prev)}
                  aria-expanded={showRecentLogs}
                  className="inline-flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F8F7F2] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0B4631] transition-colors hover:bg-[#EAF4EF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
                >
                  <span className="inline-flex items-center gap-2">
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    <span>
                      সাম্প্রতিক সবক লগ ({toBanglaDigits(hifz.recentLogs.length)} দিন)
                    </span>
                  </span>
                  {showRecentLogs ? (
                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>

                {showRecentLogs && (
                  <div className="mt-2.5 overflow-x-auto rounded-xl border border-[#E5E7EB]">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#EAF4EF] text-[#0B4631]">
                        <tr>
                          <th className="px-3 py-2 font-semibold">তারিখ</th>
                          <th className="px-3 py-2 font-semibold">সবক (পারা/পৃষ্ঠা)</th>
                          <th className="px-3 py-2 font-semibold">সাত-সবক</th>
                          <th className="px-3 py-2 font-semibold">আমুখতা</th>
                          <th className="px-3 py-2 font-semibold">উপস্থিতি</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E7EB] bg-white">
                        {hifz.recentLogs.map((log) => (
                          <tr key={log.id}>
                            <td className="whitespace-nowrap px-3 py-2 font-ui text-[#4B5563]">
                              {new Date(log.logDateIso).toLocaleDateString("bn-BD", {
                                day: "numeric",
                                month: "short",
                              })}
                            </td>
                            <td className="px-3 py-2 font-medium text-[#1F2937]">
                              পারা {toBanglaDigits(log.sabaqPara)} • পৃঃ {log.sabaqPage}
                            </td>
                            <td className="px-3 py-2 text-[#0B4631] font-semibold">
                              {log.satSabaqGrade}
                            </td>
                            <td className="px-3 py-2 text-[#4B5563]">
                              {log.amukhtaAmount}
                            </td>
                            <td className="px-3 py-2 font-semibold text-[#0B4631]">
                              {log.attendance}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Graceful Non-Hifz Department Academic & Boarding View */
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F7F2] p-4">
                <p className="text-xs font-medium text-[#4B5563]">
                  শ্রেণিকক্ষ ও বোর্ডিং উপস্থিতি
                </p>
                <p className="mt-1 text-lg font-bold text-[#0B4631]">
                  {toBanglaDigits(attendancePercent)}% উপস্থিত
                </p>
                <p className="font-ui text-xs text-[#4B5563]">
                  Regular Academic Attendance
                </p>
              </div>

              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F7F2] p-4">
                <p className="text-xs font-medium text-[#4B5563]">আবাসন অবস্থা</p>
                <p className="mt-1 text-base font-bold text-[#1F2937]">
                  {isResidential
                    ? "আবাসিক ছাত্রাবাস"
                    : "অনাবাসিক (ডে স্কলার)"}
                </p>
                <p className="font-ui text-xs text-[#4B5563]">
                  {isResidential ? "Abashik Boarding" : "Onabashik Day"}
                </p>
              </div>

              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F7F2] p-4">
                <p className="text-xs font-medium text-[#4B5563]">
                  খোরাকি / বোর্ডিং ফি স্ট্যাটাস
                </p>
                <p className="mt-1 text-sm font-bold text-[#0B4631]">
                  {data.latestKhorakiStatusBn}
                </p>
              </div>

              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F7F2] p-4">
                <p className="text-xs font-medium text-[#4B5563]">
                  গেটপাস / ছুটি স্ট্যাটাস
                </p>
                <p className="mt-1 text-sm font-bold text-[#1F2937]">
                  {data.latestGatepassStatusBn}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#C59B38]/35 bg-[#FDF8E8] p-4">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#8A691B]">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>বিভাগীয় মন্তব্য • Academic Status Note</span>
              </div>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#1F2937]">
                উক্ত শিক্ষার্থী {student.department.nameBn} বিভাগের নিয়মিত ছাত্র হিসেবে দরস ও মুতালাআয় অংশগ্রহণ করছে। বার্ষিক ও সাময়িক পরীক্ষার ফলাফল ডানপাশের ডিজিটাল মার্কশিটে সংরক্ষিত রয়েছে।
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
