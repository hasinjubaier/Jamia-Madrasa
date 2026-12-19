"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CalendarCheck2,
  DoorOpen,
  FileDown,
  GraduationCap,
  MessageSquare,
  Wallet,
} from "lucide-react";
import { toBanglaDigits } from "@/lib/hijri";
import type {
  GuardianGatepassDto,
  GuardianSmsAlertDto,
  GuardianStudentOverviewDto,
  GuardianWorkspaceDto,
} from "@/lib/portal/serializer";
import { GuardianGatepassForm } from "@/components/portal/guardian/GuardianGatepassForm";
import { GuardianKhorakiCard } from "@/components/portal/guardian/GuardianKhorakiCard";

interface GuardianWorkspaceClientProps {
  initialData: GuardianWorkspaceDto;
}

export function GuardianWorkspaceClient({
  initialData,
}: GuardianWorkspaceClientProps) {
  const [students, setStudents] = useState<GuardianStudentOverviewDto[]>(
    initialData.students
  );
  const [smsAlerts, setSmsAlerts] = useState<GuardianSmsAlertDto[]>(
    initialData.smsAlerts
  );
  const [activeStudentId, setActiveStudentId] = useState<string>(() => {
    const hifzDefault = initialData.students.find(
      (s) => s.rollNumber === "JM-HIFZ-101"
    );
    return hifzDefault?.id ?? initialData.students[0]?.id ?? "";
  });

  const activeStudent =
    students.find((s) => s.id === activeStudentId) ?? students[0] ?? null;

  function handleGatepassCreated(created: GuardianGatepassDto) {
    setStudents((prev) =>
      prev.map((st) =>
        st.id === created.studentId
          ? { ...st, gatepasses: [created, ...st.gatepasses] }
          : st
      )
    );

    const newSms: GuardianSmsAlertDto = {
      id: `local-sms-${created.id}`,
      category: "GATEPASS_REQUESTED",
      categoryLabelBn: "গেটপাস আবেদন",
      message: `গেটপাস আবেদন গৃহীত — ${created.studentNameBn} (${toBanglaDigits(created.leaveDays)} দিন)। উস্তাদ ও নাযেমে তালীমাত অনুমোদনের পর জানানো হবে।`,
      status: "DELIVERED",
      maskedPhone: initialData.maskedGuardianPhone,
      dateLabelBn: created.dateLabelBn,
      createdAtIso: created.createdAtIso,
    };
    setSmsAlerts((prev) => [newSms, ...prev]);
  }

  if (!activeStudent) {
    return (
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
        <GraduationCap
          className="mx-auto h-10 w-10 text-[#C59B38]"
          aria-hidden="true"
        />
        <h2 className="mt-3 text-lg font-bold text-[#0B4631]">
          এই মুহূর্তে আপনার অ্যাকাউন্টে কোনো সক্রিয় শিক্ষার্থী সংযুক্ত নেই
        </h2>
        <p className="mt-1 text-sm text-[#4B5563]">
          শিক্ষার্থী সংযুক্ত করতে অনুগ্রহ করে মাদ্রাসার ভর্তি অফিস বা হেল্পলাইন +880 1712-345678 নম্বরে যোগাযোগ করুন।
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Multi-Child Switcher Tabs */}
      {students.length > 1 && (
        <div
          role="tablist"
          aria-label="সংযুক্ত শিক্ষার্থী নির্বাচন"
          className="flex flex-wrap gap-2"
        >
          {students.map((st) => {
            const isSelected = st.id === activeStudent.id;
            return (
              <button
                key={st.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveStudentId(st.id)}
                className={`min-h-[44px] rounded-full border px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                  isSelected
                    ? "border-[#0B4631] bg-[#0B4631] text-white shadow-xs"
                    : "border-[#E5E7EB] bg-white text-[#1F2937] hover:border-[#0B4631]/40 hover:bg-[#EAF4EF]"
                }`}
              >
                {st.nameBn} ({st.rollNumber})
              </button>
            );
          })}
        </div>
      )}

      {/* Elevated Linked Student Summary Banner */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-start sm:items-center gap-4">
            <div className="flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-full border-2 border-[#C59B38] bg-[#EAF4EF] text-[#0B4631]">
              <GraduationCap className="h-7 w-7" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#0B4631]">
                {activeStudent.nameBn}
              </h2>
              <p className="font-ui text-xs sm:text-sm text-[#4B5563]">
                Roll: {activeStudent.rollNumber} • {activeStudent.department.nameBn}{" "}
                • {activeStudent.residentialLabelBn}
              </p>
              <p className="mt-0.5 text-xs text-[#6B7280]">
                অভিভাবক: {initialData.guardianNameBn}
                {activeStudent.section ? ` • ${activeStudent.section}` : ""}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#0B4631]/20 bg-[#EAF4EF] px-4 py-3">
              <p className="font-ui text-[11px] font-medium text-[#4B5563]">
                Boarding Attendance
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-[#0B4631]">
                <CalendarCheck2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {toBanglaDigits(activeStudent.attendancePercent)}% উপস্থিত
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-[#C59B38]/35 bg-[#FDF8E8] px-4 py-3">
              <p className="font-ui text-[11px] font-medium text-[#4B5563]">
                Latest Sabaq
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#8A691B]">
                <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {activeStudent.latestSabaqSummaryBn}
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-[#0B4631]/20 bg-[#EAF4EF] px-4 py-3">
              <p className="font-ui text-[11px] font-medium text-[#4B5563]">
                Monthly Khoraki
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0B4631]">
                <Wallet className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {activeStudent.latestKhorakiSummaryBn}
                </span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 55/45 Operational Split Workspace */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
        {/* Left Column (History & Ledger) */}
        <div className="space-y-6 xl:col-span-7">
          {/* Card 1: Recent Hifz Sabaq History */}
          <section
            id="hifz-history"
            className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-3.5">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-[#0B4631]">
                  <BookOpen
                    className="h-5 w-5 text-[#C59B38]"
                    aria-hidden="true"
                  />
                  <span>
                    সাম্প্রতিক দৈনিক সবক ও উস্তাদের মন্তব্য (Recent Hifz Sabaq History)
                  </span>
                </h2>
              </div>

              <Link
                href={`/results?roll=${encodeURIComponent(activeStudent.rollNumber)}`}
                className="inline-flex min-h-[40px] items-center rounded-lg border border-[#0B4631]/30 px-3 py-1.5 text-xs font-semibold text-[#0B4631] hover:bg-[#EAF4EF]"
              >
                পূর্ণ মার্কশিট দেখুন →
              </Link>
            </div>

            <div className="mt-4 overflow-x-auto rounded-lg border border-[#E5E7EB]">
              {activeStudent.hifzLogs.length === 0 ? (
                <p className="bg-[#F8F7F2] px-4 py-6 text-center text-xs sm:text-sm text-[#4B5563]">
                  এই শিক্ষার্থীর জন্য এখনো দৈনিক সবক রেকর্ড যুক্ত হয়নি।
                </p>
              ) : (
                <table className="w-full min-w-[540px] text-left text-xs sm:text-sm">
                  <thead className="border-b border-[#E5E7EB] bg-[#F8F7F2] text-[#4B5563]">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">তারিখ</th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        পারা ও পৃষ্ঠা
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">সবক মান</th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        উস্তাদের মন্তব্য
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {activeStudent.hifzLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-[#F8F7F2]/50">
                        <td className="px-3.5 py-3 whitespace-nowrap text-xs text-[#4B5563]">
                          {log.dateLabelBn}
                        </td>
                        <td className="px-3.5 py-3 font-medium text-[#1F2937]">
                          পারা {toBanglaDigits(log.sabaqPara)}, {log.sabaqPage}
                        </td>
                        <td className="px-3.5 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              log.gradeTone === "emerald"
                                ? "bg-[#EAF4EF] text-[#0B4631]"
                                : log.gradeTone === "gold"
                                  ? "bg-[#FDF8E8] text-[#8A691B]"
                                  : "bg-[#F3F4F6] text-[#4B5563]"
                            }`}
                          >
                            {log.satSabaqGrade}
                          </span>
                        </td>
                        <td className="px-3.5 py-3 text-xs text-[#4B5563]">
                          {log.ustadRemark ?? "নিয়মিত পড়া শুনিয়েছেন।"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          {/* Card 2: Gatepass History */}
          <section
            id="gatepass-section"
            className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-sm"
          >
            <div className="border-b border-[#E5E7EB] pb-3.5">
              <h2 className="flex items-center gap-2 text-base font-bold text-[#0B4631]">
                <DoorOpen
                  className="h-5 w-5 text-[#C59B38]"
                  aria-hidden="true"
                />
                <span>গেটপাস আবেদনের ইতিহাস (Gatepass History)</span>
              </h2>
            </div>

            <div className="mt-4 overflow-x-auto rounded-lg border border-[#E5E7EB]">
              {activeStudent.gatepasses.length === 0 ? (
                <p className="bg-[#F8F7F2] px-4 py-6 text-center text-xs sm:text-sm text-[#4B5563]">
                  এখনো কোনো গেটপাস আবেদন করা হয়নি।
                </p>
              ) : (
                <table className="w-full min-w-[540px] text-left text-xs sm:text-sm">
                  <thead className="border-b border-[#E5E7EB] bg-[#F8F7F2] text-[#4B5563]">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">তারিখ</th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        ছুটির বিবরণ
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">দিন</th>
                      <th className="px-3.5 py-2.5 font-semibold">অবস্থা</th>
                      <th className="px-3.5 py-2.5 text-right font-semibold">
                        স্লিপ
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {activeStudent.gatepasses.map((gp) => (
                      <tr key={gp.id} className="hover:bg-[#F8F7F2]/50">
                        <td className="px-3.5 py-3 whitespace-nowrap text-xs text-[#4B5563]">
                          {gp.dateLabelBn}
                        </td>
                        <td className="px-3.5 py-3 text-xs sm:text-sm font-medium text-[#1F2937]">
                          {gp.reason}
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap text-xs font-semibold text-[#1F2937]">
                          {toBanglaDigits(gp.leaveDays)} দিন
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${gp.statusMeta.badgeClasses}`}
                          >
                            {gp.statusMeta.combinedLabel}
                          </span>
                        </td>
                        <td className="px-3.5 py-3 text-right whitespace-nowrap">
                          {gp.canDownloadSlip ? (
                            <a
                              href={`/api/portal/gatepass/${gp.id}/pdf`}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#0B4631] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#073323]"
                            >
                              <FileDown
                                className="h-3.5 w-3.5 text-[#C59B38]"
                                aria-hidden="true"
                              />
                              <span>স্লিপ PDF ↓</span>
                            </a>
                          ) : (
                            <span className="text-[11px] text-[#9CA3AF]">
                              —
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          {/* Card 3: Monthly Khoraki Ledger */}
          <GuardianKhorakiCard student={activeStudent} />
        </div>

        {/* Right Column (Gatepass Form & Guardian SMS Alerts) */}
        <div className="space-y-6 xl:col-span-5">
          <GuardianGatepassForm
            key={activeStudent.id}
            students={students}
            selectedStudentId={activeStudent.id}
            defaultPickupName={`${initialData.guardianNameBn} (অভিভাবক)`}
            onGatepassCreated={handleGatepassCreated}
          />

          <section
            id="sms-alerts"
            className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-sm"
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3.5">
              <h2 className="flex items-center gap-2 text-base font-bold text-[#0B4631]">
                <MessageSquare
                  className="h-5 w-5 text-[#C59B38]"
                  aria-hidden="true"
                />
                <span>অভিভাবক SMS নোটিফিকেশন লগ (Recent SMS Alerts)</span>
              </h2>
              <span className="font-ui text-[11px] text-[#4B5563]">
                {initialData.maskedGuardianPhone}
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {smsAlerts.length === 0 ? (
                <p className="rounded-lg bg-[#F8F7F2] px-4 py-6 text-center text-xs text-[#4B5563]">
                  কোনো SMS সতর্কতা এখনো রেকর্ড হয়নি।
                </p>
              ) : (
                smsAlerts.map((sms) => (
                  <article
                    key={sms.id}
                    className="rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="rounded-full bg-[#EAF4EF] px-2.5 py-0.5 font-semibold text-[#0B4631]">
                        {sms.categoryLabelBn}
                      </span>
                      <span className="text-[#6B7280]">{sms.dateLabelBn}</span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#1F2937]">
                      {sms.message}
                    </p>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
