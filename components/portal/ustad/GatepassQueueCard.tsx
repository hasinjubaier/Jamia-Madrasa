"use client";

import React, { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  DoorOpen,
  FileDown,
  Loader2,
  ShieldAlert,
  X,
} from "lucide-react";
import { toBanglaDigits } from "@/lib/hijri";
import type { UstadGatepassItemDto } from "@/lib/portal/serializer";

interface GatepassQueueCardProps {
  pendingGatepasses: UstadGatepassItemDto[];
  recentDecisions: UstadGatepassItemDto[];
  onDecisionCompleted: (
    gatepassId: string,
    nextStatus: "APPROVED" | "REJECTED",
    approverName: string
  ) => void;
}

export function GatepassQueueCard({
  pendingGatepasses,
  recentDecisions,
  onDecisionCompleted,
}: GatepassQueueCardProps) {
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showRecent, setShowRecent] = useState(false);

  async function handleDecision(
    item: UstadGatepassItemDto,
    action: "APPROVE" | "REJECT"
  ) {
    if (busyId || item.isOwnRequest) return;
    setErrorMsg(null);
    setBusyId(item.id);

    try {
      const res = await fetch(`/api/portal/gatepass/${item.id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          remark: remarks[item.id] ?? "",
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        status?: "APPROVED" | "REJECTED";
        approverName?: string;
        error?: string;
      };

      if (!res.ok || !json.ok || !json.status) {
        setErrorMsg(json.error ?? "গেটপাস সিদ্ধান্ত গ্রহণে সমস্যা হয়েছে।");
      } else {
        onDecisionCompleted(
          item.id,
          json.status,
          json.approverName ?? "Authorized Staff"
        );
      }
    } catch {
      setErrorMsg("সার্ভার সংযোগ বিচ্ছিন্ন হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section
      id="gatepass-queue"
      className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-base sm:text-lg font-bold text-[#0B4631]">
            <DoorOpen className="h-5 w-5 text-[#C59B38]" aria-hidden="true" />
            <span>
              অপেক্ষমাণ গেটপাস ও অনুমোদন তালিকা • Pending Gatepass Queue
            </span>
          </h2>
          <p className="mt-0.5 text-xs text-[#4B5563]">
            অভিভাবক ও উস্তাদ কর্তৃক প্রেরিত অনুমোদনযোগ্য তালিকা (মেকার-চেকার নীতি)
          </p>
        </div>

        <span className="shrink-0 rounded-full bg-[#FDF8E8] border border-[#C59B38]/40 px-3 py-1 font-ui text-xs font-bold text-[#8A691B]">
          {toBanglaDigits(pendingGatepasses.length)} টি
        </span>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
        >
          {errorMsg}
        </div>
      )}

      <div className="mt-4 space-y-3.5">
        {pendingGatepasses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8F7F2] px-4 py-8 text-center">
            <Clock className="mx-auto h-7 w-7 text-[#C59B38]" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-[#1F2937]">
              কোনো অপেক্ষমাণ গেটপাস আবেদন নেই
            </p>
            <p className="mt-0.5 text-xs text-[#4B5563]">
              নতুন আবেদন জমা হলে মেকার-চেকার যাচাইয়ের জন্য এখানে প্রদর্শিত হবে।
            </p>
          </div>
        ) : (
          pendingGatepasses.map((item) => {
            const isProcessing = busyId === item.id;
            return (
              <article
                key={item.id}
                className="rounded-xl border border-[#E5E7EB] bg-[#F8F7F2]/70 p-4 transition-colors hover:bg-[#F8F7F2]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#1F2937]">
                      {item.studentNameBn}{" "}
                      <span className="font-ui text-xs font-medium text-[#4B5563]">
                        (রোল: {item.rollNumber})
                      </span>
                    </h3>
                    <p className="text-xs text-[#4B5563]">
                      {item.departmentNameBn} • ছুটি:{" "}
                      <span className="font-semibold text-[#0B4631]">
                        {toBanglaDigits(item.leaveDays)} দিন
                      </span>
                    </p>
                  </div>
                  <span className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-[#FDF8E8] text-[#8A691B] border border-[#C59B38]/35">
                    {item.createdAtLabelBn}
                  </span>
                </div>

                <p className="mt-2 text-xs sm:text-sm text-[#1F2937]">
                  <span className="font-semibold text-[#4B5563]">কারণ:</span>{" "}
                  {item.reason}
                </p>

                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#4B5563]">
                  <span>গ্রহণকারী: {item.requestedByName}</span>
                  <span>অনুরোধকারী: {item.makerUstadName}</span>
                </div>

                {item.isOwnRequest ? (
                  <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#C59B38]/40 bg-[#FDF8E8] px-3 py-2 text-xs font-medium text-[#8A691B]">
                    <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      মেকার-চেকার নীতি: আপনি নিজে এই আবেদন তৈরি করেছেন — অন্য অনুমোদিত উস্তাদ সিদ্ধান্ত নেবেন।
                    </span>
                  </div>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    <input
                      type="text"
                      aria-label={`${item.studentNameBn} সিদ্ধান্ত মন্তব্য`}
                      value={remarks[item.id] ?? ""}
                      onChange={(e) =>
                        setRemarks((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                      placeholder="মন্তব্য / বাতিলের কারণ (ঐচ্ছিক)"
                      maxLength={200}
                      className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs text-[#1F2937] focus:border-[#0B4631] focus:outline-none"
                    />

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => handleDecision(item, "REJECT")}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60"
                      >
                        {isProcessing ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>বাতিল (Reject)</span>
                      </button>

                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => handleDecision(item, "APPROVE")}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0B4631] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#073323] disabled:opacity-60"
                      >
                        {isProcessing ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5 text-[#C59B38]" aria-hidden="true" />
                        )}
                        <span>অনুমোদন (Approve)</span>
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Collapsible Recent Decisions */}
      <div className="mt-5 border-t border-[#E5E7EB] pt-4">
        <button
          type="button"
          onClick={() => setShowRecent((v) => !v)}
          className="flex min-h-[44px] w-full items-center justify-between rounded-lg bg-[#F8F7F2] px-3.5 py-2 text-xs font-semibold text-[#0B4631] hover:bg-[#EAF4EF]"
        >
          <span>
            সাম্প্রতিক অনুমোদিত/বাতিল সিদ্ধান্ত ({toBanglaDigits(recentDecisions.length)}টি)
          </span>
          {showRecent ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        {showRecent && (
          <div className="mt-3 space-y-2">
            {recentDecisions.length === 0 ? (
              <p className="px-2 py-3 text-xs text-[#4B5563]">
                কোনো সাম্প্রতিক সিদ্ধান্ত নেই।
              </p>
            ) : (
              recentDecisions.map((dec) => (
                <div
                  key={dec.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#1F2937]">
                      {dec.studentNameBn} ({toBanglaDigits(dec.leaveDays)} দিন)
                    </p>
                    <p className="text-[11px] text-[#4B5563]">
                      সিদ্ধান্তকারী: {dec.approverName ?? "স্টাফ"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${dec.statusMeta.badgeClasses}`}
                    >
                      {dec.statusMeta.labelBn}
                    </span>
                    {dec.status === "APPROVED" && (
                      <a
                        href={`/api/portal/gatepass/${dec.id}/pdf`}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[#0B4631]/30 px-2.5 py-1 text-[11px] font-semibold text-[#0B4631] hover:bg-[#EAF4EF]"
                      >
                        <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>PDF</span>
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </section>
  );
}
