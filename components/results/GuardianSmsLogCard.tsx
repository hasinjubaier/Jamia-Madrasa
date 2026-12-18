"use client";

import React from "react";
import { Bell, CheckCircle2, Clock, MessageSquare, ShieldCheck } from "lucide-react";
import type { SerializedGuardianAlertItem } from "@/lib/results/serializer";

interface GuardianSmsLogCardProps {
  alerts: SerializedGuardianAlertItem[];
  maskedGuardianPhone: string;
}

function formatShortBanglaDate(isoString: string): string {
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "সাম্প্রতিক";
    return date.toLocaleDateString("bn-BD", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "সাম্প্রতিক";
  }
}

export function GuardianSmsLogCard({
  alerts,
  maskedGuardianPhone,
}: GuardianSmsLogCardProps) {
  return (
    <div className="print:hidden border-t border-[#E5E7EB] pt-5">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF4EF] text-[#0B4631]">
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#1F2937]">
              অভিভাবক SMS অ্যালার্ট লগ •{" "}
              <span className="font-ui text-xs sm:text-sm font-semibold text-[#0B4631]">
                Guardian SMS Alert Log
              </span>
            </h3>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F8F7F2] px-3 py-1 font-ui text-xs font-semibold text-[#4B5563]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#0B4631]" aria-hidden="true" />
          <span>{maskedGuardianPhone}</span>
        </span>
      </div>

      {alerts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8F7F2] px-4 py-5 text-center text-xs text-[#4B5563]">
          সাম্প্রতিক কোনো SMS বা গেটপাস নোটিফিকেশন এখনো রেকর্ড হয়নি।
        </div>
      ) : (
        <ul className="space-y-2.5">
          {alerts.map((alert) => {
            const pillClass =
              alert.tone === "emerald"
                ? "bg-[#EAF4EF] text-[#0B4631] border-[#0B4631]/20"
                : alert.tone === "gold"
                  ? "bg-[#FDF8E8] text-[#8A691B] border-[#C59B38]/35"
                  : "bg-sky-50 text-sky-800 border-sky-200";

            return (
              <li
                key={alert.id}
                className="flex flex-col gap-2 rounded-xl border border-[#E5E7EB] bg-[#F8F7F2]/60 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#0B4631]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-[#1F2937]">
                      {alert.titleBn} —{" "}
                      <span className="font-normal text-[#4B5563]">
                        {formatShortBanglaDate(alert.dateIso)}
                      </span>
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#4B5563]">
                      {alert.detailBn}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pl-6 sm:pl-0">
                  <span className="inline-flex items-center gap-1 font-ui text-[11px] text-[#4B5563]">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    <span>{formatShortBanglaDate(alert.dateIso)}</span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${pillClass}`}
                  >
                    <Bell className="h-2.5 w-2.5" aria-hidden="true" />
                    <span>{alert.statusLabelBn}</span>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
