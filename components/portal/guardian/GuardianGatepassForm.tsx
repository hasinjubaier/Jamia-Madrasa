"use client";

import React, { useState } from "react";
import { AlertCircle, CheckCircle2, DoorOpen, Loader2, Send } from "lucide-react";
import { toBanglaDigits } from "@/lib/hijri";
import {
  GATEPASS_LEAVE_DAYS_MAX,
  GATEPASS_LEAVE_DAYS_MIN,
  GATEPASS_REASON_MAX_CHARS,
} from "@/lib/validation/portal-ops";
import type {
  GuardianGatepassDto,
  GuardianStudentOverviewDto,
} from "@/lib/portal/serializer";

interface GuardianGatepassFormProps {
  students: GuardianStudentOverviewDto[];
  selectedStudentId: string;
  defaultPickupName: string;
  onGatepassCreated: (created: GuardianGatepassDto) => void;
}

export function GuardianGatepassForm({
  students,
  selectedStudentId,
  defaultPickupName,
  onGatepassCreated,
}: GuardianGatepassFormProps) {
  const [studentId, setStudentId] = useState(
    selectedStudentId || students[0]?.id || ""
  );
  const [leaveDays, setLeaveDays] = useState<number>(1);
  const [reason, setReason] = useState("");
  const [pickupPersonName, setPickupPersonName] = useState(defaultPickupName);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isSubmitting || !studentId) return;
    setStatusMessage(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/portal/guardian/gatepass", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          leaveDays,
          reason,
          pickupPersonName,
        }),
      });

      const json = (await res.json()) as {
        ok?: boolean;
        gatepass?: GuardianGatepassDto;
        error?: string;
      };

      if (!res.ok || !json.ok || !json.gatepass) {
        setStatusMessage({
          type: "error",
          text: json.error ?? "গেটপাস আবেদন জমা দিতে সমস্যা হয়েছে।",
        });
      } else {
        onGatepassCreated(json.gatepass);
        setReason("");
        setLeaveDays(1);
        setStatusMessage({
          type: "success",
          text: "আপনার গেটপাস আবেদন সফলভাবে জমা হয়েছে। উস্তাদ ও নাযেমে তালীমাত অনুমোদনের পর স্লিপ ডাউনলোড করতে পারবেন।",
        });
      }
    } catch {
      setStatusMessage({
        type: "error",
        text: "সার্ভারের সাথে সংযোগ বিচ্ছিন্ন হয়েছে। আবার চেষ্টা করুন।",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      id="gatepass-request-form"
      className="rounded-xl border border-[#E5E7EB] border-t-4 border-t-[#C59B38] bg-white p-5 sm:p-6 shadow-sm"
    >
      <div className="border-b border-[#E5E7EB] pb-3.5">
        <h2 className="flex items-center gap-2 text-base font-bold text-[#0B4631]">
          <DoorOpen className="h-5 w-5 text-[#C59B38]" aria-hidden="true" />
          <span>
            নতুন ছুটি / গেটপাস আবেদন • Request Student Gatepass
          </span>
        </h2>
        <p className="mt-0.5 text-xs text-[#4B5563]">
          শিক্ষার্থীকে মাদ্রাসা থেকে নিতে অনুমোদিত গেটপাসের জন্য আবেদন করুন
        </p>
      </div>

      {statusMessage && (
        <div
          role={statusMessage.type === "error" ? "alert" : "status"}
          className={`mt-4 flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
            statusMessage.type === "success"
              ? "border-[#0B4631]/25 bg-[#EAF4EF] text-[#0B4631]"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {statusMessage.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <label
            htmlFor="gatepass-student-select"
            className="block text-xs font-semibold text-[#1F2937]"
          >
            শিক্ষার্থী নির্বাচন করুন / Select Student *
          </label>
          <select
            id="gatepass-student-select"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            required
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs sm:text-sm text-[#1F2937] focus:border-[#0B4631] focus:outline-none"
          >
            {students.map((st) => (
              <option key={st.id} value={st.id}>
                {st.nameBn} (Roll: {st.rollNumber})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="gatepass-leave-days"
            className="block text-xs font-semibold text-[#1F2937]"
          >
            ছুটি / গেটপাসের মেয়াদ (দিন) / Duration (Days) *
          </label>
          <input
            id="gatepass-leave-days"
            type="number"
            min={GATEPASS_LEAVE_DAYS_MIN}
            max={GATEPASS_LEAVE_DAYS_MAX}
            required
            value={leaveDays}
            onChange={(e) => setLeaveDays(Number(e.target.value))}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white px-3 font-ui text-sm text-[#1F2937] focus:border-[#0B4631] focus:outline-none"
          />
          <p className="mt-1 text-[11px] text-[#4B5563]">
            সর্বনিম্ন ১ দিন থেকে সর্বোচ্চ {toBanglaDigits(GATEPASS_LEAVE_DAYS_MAX)} দিন অনুমোদনযোগ্য
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="gatepass-reason"
              className="block text-xs font-semibold text-[#1F2937]"
            >
              আবেদনের কারণ / Reason for Gatepass *
            </label>
            <span className="font-ui text-[11px] text-[#4B5563]">
              {toBanglaDigits(reason.trim().length)} /{" "}
              {toBanglaDigits(GATEPASS_REASON_MAX_CHARS)}
            </span>
          </div>
          <textarea
            id="gatepass-reason"
            rows={3}
            required
            minLength={5}
            maxLength={GATEPASS_REASON_MAX_CHARS}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="যেমন: মেডিকেল চেকআপ ও চোখের ডাক্তার দেখানো অথবা পারিবারিক জরুরি কাজ..."
            className="mt-1.5 w-full rounded-lg border border-[#E5E7EB] bg-white p-3 text-xs sm:text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="gatepass-pickup-name"
            className="block text-xs font-semibold text-[#1F2937]"
          >
            অভিভাবক / গ্রহণকারী ব্যক্তির নাম (Pickup Person) *
          </label>
          <input
            id="gatepass-pickup-name"
            type="text"
            required
            minLength={2}
            maxLength={120}
            value={pickupPersonName}
            onChange={(e) => setPickupPersonName(e.target.value)}
            placeholder="অভিভাবকের পূর্ণ নাম ও সম্পর্ক"
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs sm:text-sm text-[#1F2937] focus:border-[#0B4631] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting || students.length === 0}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B4631] px-4 py-3 text-xs sm:text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#073323] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-4 w-4 text-[#C59B38]" aria-hidden="true" />
          )}
          <span>
            {isSubmitting
              ? "জমা দেওয়া হচ্ছে..."
              : "গেটপাস আবেদন জমা দিন → (Submit Request)"}
          </span>
        </button>
      </form>
    </section>
  );
}
