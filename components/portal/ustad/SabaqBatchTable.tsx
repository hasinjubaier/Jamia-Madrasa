"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  MessageSquare,
  Search,
  AlertCircle,
} from "lucide-react";
import { toBanglaDigits } from "@/lib/hijri";
import {
  SAT_SABAQ_GRADES,
  SABAQ_PAGE_MAX,
  SABAQ_PARA_MAX,
} from "@/lib/validation/portal-ops";
import type { UstadStudentRowDto } from "@/lib/portal/serializer";

interface DraftSabaqRowState {
  sabaqPara: number;
  sabaqPage: number;
  satSabaqGrade: string;
  amukhtaAmount: string;
  ustadRemark: string;
  isPresent: boolean;
}

interface SabaqBatchTableProps {
  departments: Array<{
    id: string;
    slug: string;
    nameBn: string;
    nameEn: string;
  }>;
  students: UstadStudentRowDto[];
  todayIso: string;
  onBatchSaved: (result: {
    savedCount: number;
    smsCount: number;
    presentCount: number;
    totalVisible: number;
  }) => void;
}

function buildInitialDraft(student: UstadStudentRowDto): DraftSabaqRowState {
  return {
    sabaqPara: student.latestSabaq?.sabaqPara ?? 17,
    sabaqPage: student.latestSabaq?.sabaqPageNumber ?? 1,
    satSabaqGrade:
      student.latestSabaq?.satSabaqGrade ?? SAT_SABAQ_GRADES[0].labelBn,
    amukhtaAmount: student.latestSabaq?.amukhtaAmount ?? "১ পারা",
    ustadRemark: student.latestSabaq?.ustadRemark ?? "",
    isPresent: student.latestSabaq
      ? student.latestSabaq.attendance !== "ABSENT"
      : true,
  };
}

export function SabaqBatchTable({
  departments,
  students,
  todayIso,
  onBatchSaved,
}: SabaqBatchTableProps) {
  const [selectedDeptId, setSelectedDeptId] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [logDate, setLogDate] = useState(todayIso);
  const [sendGuardianSms, setSendGuardianSms] = useState(true);

  const [drafts, setDrafts] = useState<Record<string, DraftSabaqRowState>>(() => {
    const initial: Record<string, DraftSabaqRowState> = {};
    for (const s of students) {
      initial[s.id] = buildInitialDraft(s);
    }
    return initial;
  });

  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (selectedDeptId !== "ALL" && s.department.id !== selectedDeptId) {
        return false;
      }
      if (!q) return true;
      return (
        s.nameBn.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q)
      );
    });
  }, [students, selectedDeptId, searchQuery]);

  function updateDraft(
    studentId: string,
    patch: Partial<DraftSabaqRowState>
  ) {
    setDrafts((prev) => {
      const current = prev[studentId] ?? {
        sabaqPara: 17,
        sabaqPage: 1,
        satSabaqGrade: SAT_SABAQ_GRADES[0].labelBn,
        amukhtaAmount: "১ পারা",
        ustadRemark: "",
        isPresent: true,
      };
      return {
        ...prev,
        [studentId]: { ...current, ...patch },
      };
    });
  }

  async function handleSaveBatch(e: React.FormEvent) {
    e.preventDefault();
    if (isSaving || filteredStudents.length === 0) return;
    setFeedback(null);
    setIsSaving(true);

    const entries = filteredStudents.map((s) => {
      const d = drafts[s.id] ?? buildInitialDraft(s);
      return {
        studentId: s.id,
        sabaqPara: d.sabaqPara,
        sabaqPage: d.sabaqPage,
        satSabaqGrade: d.satSabaqGrade,
        amukhtaAmount: d.amukhtaAmount,
        ustadRemark: d.ustadRemark,
        isPresent: d.isPresent,
      };
    });

    try {
      const res = await fetch("/api/portal/ustad/sabaq-batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate,
          sendGuardianSms,
          entries,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        savedCount?: number;
        smsCount?: number;
        error?: string;
      };

      if (!res.ok || !json.ok) {
        setFeedback({
          type: "error",
          text: json.error ?? "সবক ব্যাচ সংরক্ষণে সমস্যা হয়েছে।",
        });
      } else {
        const savedCount = json.savedCount ?? entries.length;
        const smsCount = json.smsCount ?? 0;
        const presentCount = entries.filter((item) => item.isPresent).length;
        setFeedback({
          type: "success",
          text: `${toBanglaDigits(savedCount)} জন শিক্ষার্থীর দৈনিক সবক সংরক্ষিত ও ${toBanglaDigits(smsCount)}টি অভিভাবক SMS লগ সম্পন্ন হয়েছে।`,
        });
        onBatchSaved({
          savedCount,
          smsCount,
          presentCount,
          totalVisible: entries.length,
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "সার্ভার সংযোগ বিচ্ছিন্ন হয়েছে। আবার চেষ্টা করুন।",
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section
      id="sabaq-entry"
      className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#0B4631]">
            দৈনিক হিফজ ও সবক এন্ট্রি • Daily Hifz &amp; Sabaq Entry
          </h2>
          <p className="text-xs text-[#4B5563]">
            পারা, পৃষ্ঠা, সাত-সবক মান ও উপস্থিতি নির্ধারণ করে এক ক্লিকে অভিভাবক SMS পাঠান
          </p>
        </div>
        <span className="rounded-full bg-[#EAF4EF] px-3 py-1 text-xs font-semibold text-[#0B4631]">
          দৃশ্যমান: {toBanglaDigits(filteredStudents.length)} জন
        </span>
      </div>

      {/* Filter Toolbar */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="ustad-dept-filter" className="sr-only">
            বিভাগ নির্বাচন করুন
          </label>
          <select
            id="ustad-dept-filter"
            value={selectedDeptId}
            onChange={(e) => setSelectedDeptId(e.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2] px-3 text-xs sm:text-sm font-medium text-[#1F2937] focus:border-[#0B4631] focus:outline-none"
          >
            <option value="ALL">সকল বিভাগ • All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nameBn}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ustad-sabaq-date" className="sr-only">
            সবকের তারিখ
          </label>
          <input
            id="ustad-sabaq-date"
            type="date"
            value={logDate}
            onChange={(e) => setLogDate(e.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2] px-3 font-ui text-xs sm:text-sm text-[#1F2937] focus:border-[#0B4631] focus:outline-none"
          />
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B5563]"
            aria-hidden="true"
          />
          <label htmlFor="ustad-student-search" className="sr-only">
            শিক্ষার্থী খুঁজুন
          </label>
          <input
            id="ustad-student-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="শিক্ষার্থী বা রোল খুঁজুন..."
            className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white pl-9 pr-3 text-xs sm:text-sm text-[#1F2937] placeholder:text-[#6B7280] focus:border-[#0B4631] focus:outline-none"
          />
        </div>
      </div>

      {/* Feedback Toast */}
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`mt-4 flex items-center gap-2 rounded-lg border px-4 py-3 text-xs sm:text-sm font-medium ${
            feedback.type === "success"
              ? "border-[#0B4631]/25 bg-[#EAF4EF] text-[#0B4631]"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <form onSubmit={handleSaveBatch} className="mt-4 space-y-4">
        {filteredStudents.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#E5E7EB] bg-[#F8F7F2] px-4 py-8 text-center text-sm text-[#4B5563]">
            নির্বাচিত ফিল্টারে কোনো শিক্ষার্থী পাওয়া যায়নি।
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
            <table className="w-full min-w-[700px] text-left text-xs sm:text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F8F7F2] text-[#4B5563]">
                <tr>
                  <th className="px-3 py-3 font-semibold">শিক্ষার্থী ও রোল</th>
                  <th className="px-3 py-3 font-semibold">পারা (Para)</th>
                  <th className="px-3 py-3 font-semibold">পৃষ্ঠা (Page)</th>
                  <th className="px-3 py-3 font-semibold">সবক মান (Grade)</th>
                  <th className="px-3 py-3 font-semibold">আমুখতা ও মন্তব্য</th>
                  <th className="px-3 py-3 text-center font-semibold">
                    উপস্থিতি
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filteredStudents.map((student) => {
                  const row = drafts[student.id] ?? buildInitialDraft(student);
                  return (
                    <tr key={student.id} className="hover:bg-[#F8F7F2]/60">
                      <td className="px-3 py-3 align-top">
                        <p className="font-bold text-[#1F2937]">
                          {student.nameBn}
                        </p>
                        <p className="mt-0.5 font-ui text-[11px] text-[#4B5563]">
                          রোল: {student.rollNumber} • {student.department.nameBn}
                        </p>
                      </td>

                      <td className="px-2 py-3 align-top">
                        <select
                          aria-label={`${student.nameBn} পারা`}
                          value={row.sabaqPara}
                          onChange={(e) =>
                            updateDraft(student.id, {
                              sabaqPara: Number(e.target.value),
                            })
                          }
                          className="min-h-[44px] w-24 rounded-lg border border-[#E5E7EB] bg-white px-2 text-xs font-medium text-[#1F2937] focus:border-[#0B4631] focus:outline-none"
                        >
                          {Array.from(
                            { length: SABAQ_PARA_MAX },
                            (_, i) => i + 1
                          ).map((p) => (
                            <option key={p} value={p}>
                              পারা {toBanglaDigits(p)}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-2 py-3 align-top">
                        <select
                          aria-label={`${student.nameBn} পৃষ্ঠা`}
                          value={row.sabaqPage}
                          onChange={(e) =>
                            updateDraft(student.id, {
                              sabaqPage: Number(e.target.value),
                            })
                          }
                          className="min-h-[44px] w-24 rounded-lg border border-[#E5E7EB] bg-white px-2 text-xs font-medium text-[#1F2937] focus:border-[#0B4631] focus:outline-none"
                        >
                          {Array.from(
                            { length: SABAQ_PAGE_MAX },
                            (_, i) => i + 1
                          ).map((pg) => (
                            <option key={pg} value={pg}>
                              পৃষ্ঠা {toBanglaDigits(pg)}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-2 py-3 align-top">
                        <select
                          aria-label={`${student.nameBn} সবক মান`}
                          value={row.satSabaqGrade}
                          onChange={(e) =>
                            updateDraft(student.id, {
                              satSabaqGrade: e.target.value,
                            })
                          }
                          className="min-h-[44px] w-36 rounded-lg border border-[#E5E7EB] bg-[#EAF4EF] px-2 text-xs font-semibold text-[#0B4631] focus:border-[#0B4631] focus:outline-none"
                        >
                          {SAT_SABAQ_GRADES.map((g) => (
                            <option key={g.code} value={g.labelBn}>
                              {g.labelBn}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-2 py-3 align-top">
                        <div className="space-y-1.5">
                          <input
                            type="text"
                            aria-label={`${student.nameBn} আমুখতা`}
                            value={row.amukhtaAmount}
                            onChange={(e) =>
                              updateDraft(student.id, {
                                amukhtaAmount: e.target.value,
                              })
                            }
                            placeholder="১ পারা"
                            maxLength={80}
                            className="h-9 w-36 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs text-[#1F2937] focus:border-[#0B4631] focus:outline-none"
                          />
                          <input
                            type="text"
                            aria-label={`${student.nameBn} মন্তব্য`}
                            value={row.ustadRemark}
                            onChange={(e) =>
                              updateDraft(student.id, {
                                ustadRemark: e.target.value,
                              })
                            }
                            placeholder="উস্তাদের মন্তব্য (ঐচ্ছিক)"
                            maxLength={200}
                            className="h-9 w-36 rounded-md border border-[#E5E7EB] bg-[#F8F7F2] px-2.5 text-[11px] text-[#4B5563] focus:border-[#0B4631] focus:outline-none"
                          />
                        </div>
                      </td>

                      <td className="px-3 py-3 text-center align-middle">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={row.isPresent}
                          aria-label={`${student.nameBn} উপস্থিতি টগল`}
                          onClick={() =>
                            updateDraft(student.id, {
                              isPresent: !row.isPresent,
                            })
                          }
                          className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-[#0B4631] focus:ring-offset-1 ${
                            row.isPresent ? "bg-[#0B4631]" : "bg-[#D1D5DB]"
                          }`}
                        >
                          <span
                            className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform ${
                              row.isPresent ? "translate-x-6" : "translate-x-0.5"
                            }`}
                          />
                        </button>
                        <p className="mt-1 text-[10px] font-medium text-[#4B5563]">
                          {row.isPresent ? "উপস্থিত" : "অনুপস্থিত"}
                        </p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* SMS Toggle & Save CTA */}
        <div className="flex flex-col gap-3 rounded-xl border border-[#E5E7EB] bg-[#F8F7F2] p-4">
          <label className="flex cursor-pointer items-center gap-2.5 text-xs sm:text-sm font-medium text-[#1F2937]">
            <input
              type="checkbox"
              checked={sendGuardianSms}
              onChange={(e) => setSendGuardianSms(e.target.checked)}
              className="h-4 w-4 rounded border-[#0B4631] accent-[#0B4631]"
            />
            <span>
              সংরক্ষণের সাথে সাথে প্রত্যেক অভিভাবকের মোবাইলে দৈনিক সবক SMS পাঠান (Send Guardian SMS)
            </span>
          </label>

          <button
            type="submit"
            disabled={isSaving || filteredStudents.length === 0}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B4631] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#073323] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <MessageSquare className="h-4 w-4 text-[#C59B38]" aria-hidden="true" />
            )}
            <span>
              {isSaving
                ? "সংরক্ষণ করা হচ্ছে..."
                : "সংরক্ষণ করুন ও অভিভাবককে SMS পাঠান • Save & Send Guardian SMS"}
            </span>
          </button>
        </div>
      </form>
    </section>
  );
}
