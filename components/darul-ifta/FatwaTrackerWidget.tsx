"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, FileSearch, Loader2 } from "lucide-react";
import type { SerializedFatwaTrackerDto } from "@/lib/darul-ifta/serializer";
import { validateTrackingCode } from "@/lib/validation/darul-ifta";

export function FatwaTrackerWidget() {
  const [codeInput, setCodeInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<SerializedFatwaTrackerDto | null>(null);

  async function handleTrack(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const check = validateTrackingCode(codeInput);
    if (!check.valid) {
      setResult(null);
      setErrorMsg(check.error ?? "সঠিক ট্র্যাকিং কোড লিখুন।");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `/api/darul-ifta/track?code=${encodeURIComponent(check.normalized)}`,
        { method: "GET", cache: "no-store" }
      );
      const json = (await res.json()) as
        | SerializedFatwaTrackerDto
        | { error?: string };

      if (!res.ok || !("trackingCode" in json)) {
        setResult(null);
        setErrorMsg(
          ("error" in json && json.error) ||
            "প্রদত্ত ট্র্যাকিং কোডটি খুঁজে পাওয়া যায়নি।"
        );
      } else {
        setResult(json);
      }
    } catch {
      setResult(null);
      setErrorMsg("সার্ভারে সংযোগ করা যাচ্ছে না। পুনরায় চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-label="Fatwa Status Tracker"
      className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
    >
      <div className="mb-3 flex items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EAF4EF] text-[#0B4631]">
          <FileSearch className="h-4 w-4" aria-hidden="true" />
        </span>
        <h2 className="text-sm sm:text-base font-bold text-[#1F2937]">
          ট্র্যাকিং কোড দিয়ে অবস্থা জানুন
        </h2>
      </div>

      <form onSubmit={handleTrack} className="flex flex-col gap-2 sm:flex-row" noValidate>
        <label htmlFor="fatwa-tracker-input" className="sr-only">
          Fatwa Tracking Code
        </label>
        <input
          id="fatwa-tracker-input"
          type="text"
          value={codeInput}
          onChange={(e) => setCodeInput(e.target.value)}
          placeholder="যেমন: IF-1448-0032"
          className="min-h-[44px] flex-1 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 font-ui text-xs sm:text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0B4631] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#073323] disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <span>যাচাই করুন (Check)</span>
          )}
        </button>
      </form>

      {errorMsg && (
        <p role="alert" className="mt-2.5 text-xs font-medium text-red-600">
          {errorMsg}
        </p>
      )}

      {result && (
        <div className="mt-3.5 rounded-xl border border-[#0B4631]/20 bg-[#F8F7F2] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-ui text-xs font-bold text-[#0B4631]">
              {result.trackingCode}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF8E8] border border-[#C59B38]/35 px-2.5 py-0.5 text-[11px] font-bold text-[#8A691B]">
              {result.stage === 4 ? (
                <CheckCircle2 className="h-3 w-3 text-[#0B4631]" aria-hidden="true" />
              ) : (
                <Clock className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{result.stageLabelBn}</span>
            </span>
          </div>

          {/* 4-Stage Maker-Checker Progress Bar */}
          <div
            aria-label={`Stage ${result.stage} of ${result.totalStages}`}
            className="grid grid-cols-4 gap-1"
          >
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={`h-1.5 rounded-full ${
                  step <= result.stage ? "bg-[#0B4631]" : "bg-[#E5E7EB]"
                }`}
              />
            ))}
          </div>

          <p className="text-xs font-semibold text-[#1F2937] line-clamp-2">
            {result.questionTitleBn}
          </p>
          <p className="font-ui text-[11px] text-[#4B5563]">
            {result.stageLabelEn} • {result.hijriDateLabel}
          </p>

          {result.publicUrl && (
            <Link
              href={result.publicUrl}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#EAF4EF] border border-[#0B4631]/25 px-3 py-2 text-xs font-bold text-[#0B4631] hover:bg-[#0B4631] hover:text-white transition-colors"
            >
              <span>পূর্ণাঙ্গ ফতোয়া দেখুন</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
