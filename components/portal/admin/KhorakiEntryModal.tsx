"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Wallet, X } from "lucide-react";
import { toBanglaDigits } from "@/lib/hijri";
import type { UnifiedLedgerRowDto } from "@/lib/portal/accounts-ledger";
import {
  KHORAKI_AMOUNT_MAX,
  KHORAKI_AMOUNT_MIN,
} from "@/lib/validation/khoraki";

export interface KhorakiStudentOption {
  id: string;
  rollNumber: string;
  nameBn: string;
  monthlyKhoraki: number;
}

interface KhorakiEntryModalProps {
  open: boolean;
  onClose: () => void;
  students: KhorakiStudentOption[];
  defaultBillingMonth: string;
  onRecorded: (row: UnifiedLedgerRowDto, amountBdt: number) => void;
}

export function KhorakiEntryModal({
  open,
  onClose,
  students,
  defaultBillingMonth,
  onRecorded,
}: KhorakiEntryModalProps) {
  const [studentId, setStudentId] = useState(students[0]?.id ?? "");
  const [billingMonth, setBillingMonth] = useState(defaultBillingMonth);
  const [amountBdt, setAmountBdt] = useState<number>(
    students[0]?.monthlyKhoraki && students[0].monthlyKhoraki >= 100
      ? students[0].monthlyKhoraki
      : 2500
  );
  const [channel, setChannel] = useState("CASH_OFFICE");
  const [referenceNote, setReferenceNote] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  function handleStudentChange(nextId: string) {
    setStudentId(nextId);
    const chosen = students.find((s) => s.id === nextId);
    if (chosen && chosen.monthlyKhoraki >= KHORAKI_AMOUNT_MIN) {
      setAmountBdt(chosen.monthlyKhoraki);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isSaving || !studentId) return;
    setErrorMsg(null);
    setIsSaving(true);

    try {
      const res = await fetch("/api/portal/admin/khoraki", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          billingMonth,
          amountBdt,
          paymentChannel: channel,
          referenceNote: referenceNote || null,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        amountBdt?: number;
        row?: UnifiedLedgerRowDto;
        error?: string;
      };

      if (!res.ok || !json.ok || !json.row) {
        setErrorMsg(json.error ?? "খোরাকি এন্ট্রি সংরক্ষণে সমস্যা হয়েছে।");
      } else {
        onRecorded(json.row, json.amountBdt ?? amountBdt);
        setReferenceNote("");
        onClose();
      }
    } catch {
      setErrorMsg("সার্ভারের সাথে সংযোগ বিচ্ছিন্ন হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ছাত্র খোরাকি এন্ট্রি ফরম"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#E5E7EB] border-t-4 border-t-[#C59B38] bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] pb-3.5">
          <div>
            <h2 className="flex items-center gap-2 text-base sm:text-lg font-bold text-[#0B4631]">
              <Wallet className="h-5 w-5 text-[#C59B38]" aria-hidden="true" />
              <span>নতুন খোরাকি এন্ট্রি • Record Student Khoraki</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#4B5563]">
              শিক্ষার্থীর মাসিক আবাসিক খোরাকি সংগ্রহ ও অভিভাবককে SMS রসিদ প্রেরণ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E7EB] bg-[#F8F7F2] text-[#4B5563] hover:bg-[#EAF4EF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="khoraki-student-select"
              className="block text-xs font-semibold text-[#1F2937]"
            >
              শিক্ষার্থী নির্বাচন করুন *
            </label>
            <select
              id="khoraki-student-select"
              value={studentId}
              onChange={(e) => handleStudentChange(e.target.value)}
              required
              className="mt-1 min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs sm:text-sm text-[#1F2937] focus:border-[#0B4631] focus:outline-none"
            >
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.nameBn} ({st.rollNumber})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="khoraki-billing-month"
                className="block text-xs font-semibold text-[#1F2937]"
              >
                বিলিং মাস (Billing Month) *
              </label>
              <input
                id="khoraki-billing-month"
                type="text"
                required
                minLength={3}
                maxLength={60}
                value={billingMonth}
                onChange={(e) => setBillingMonth(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs sm:text-sm text-[#1F2937] focus:border-[#0B4631] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="khoraki-amount"
                className="block text-xs font-semibold text-[#1F2937]"
              >
                পরিমাণ (BDT ৳) *
              </label>
              <input
                id="khoraki-amount"
                type="number"
                required
                min={KHORAKI_AMOUNT_MIN}
                max={KHORAKI_AMOUNT_MAX}
                value={amountBdt}
                onChange={(e) => setAmountBdt(Number(e.target.value))}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white px-3 font-ui text-sm font-semibold text-[#1F2937] focus:border-[#0B4631] focus:outline-none"
              />
              <p className="mt-0.5 text-[10px] text-[#4B5563]">
                ৳{toBanglaDigits(KHORAKI_AMOUNT_MIN)} – ৳
                {toBanglaDigits(KHORAKI_AMOUNT_MAX)}
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="khoraki-channel"
              className="block text-xs font-semibold text-[#1F2937]"
            >
              পেমেন্ট মাধ্যম (Payment Channel) *
            </label>
            <select
              id="khoraki-channel"
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs sm:text-sm text-[#1F2937] focus:border-[#0B4631] focus:outline-none"
            >
              <option value="CASH_OFFICE">অফিস ক্যাশ (Cash Office)</option>
              <option value="BKASH">বিকাশ (bKash)</option>
              <option value="NAGAD">নগদ (Nagad)</option>
              <option value="ROCKET">রকেট (Rocket)</option>
              <option value="SSLCOMMERZ_CARD">কার্ড / ব্যাংকিং (SSLCommerz)</option>
              <option value="BANK_TRANSFER">ব্যাংক ট্রান্সফার (Bank Transfer)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="khoraki-ref"
              className="block text-xs font-semibold text-[#1F2937]"
            >
              মন্তব্য / ভাউচার রেফারেন্স (ঐচ্ছিক)
            </label>
            <input
              id="khoraki-ref"
              type="text"
              maxLength={120}
              value={referenceNote}
              onChange={(e) => setReferenceNote(e.target.value)}
              placeholder="যেমন: পিতার সরাসরি উপস্থিতিতে পরিশোধ"
              className="mt-1 min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs sm:text-sm text-[#1F2937] focus:border-[#0B4631] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-lg border border-[#E5E7EB] bg-white px-4 text-xs sm:text-sm font-semibold text-[#4B5563] hover:bg-[#F8F7F2]"
            >
              বাতিল করুন
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B4631] px-5 text-xs sm:text-sm font-semibold text-white hover:bg-[#073323] disabled:opacity-60"
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-[#C59B38]" />
              )}
              <span>সংরক্ষণ ও রসিদ তৈরি করুন</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
