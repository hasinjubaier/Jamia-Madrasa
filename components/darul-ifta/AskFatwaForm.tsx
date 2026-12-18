"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Feather,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { toBanglaDigits } from "@/lib/hijri";
import {
  countMultilingualWords,
  DARUL_IFTA_CATEGORIES,
  FATWA_QUESTION_MAX_WORDS,
  validateAskFatwaInput,
} from "@/lib/validation/darul-ifta";

interface SubmittedState {
  trackingCode: string;
  category: string;
  hijriDateLabel: string;
  stageLabelBn: string;
}

export function AskFatwaForm() {
  const [category, setCategory] = useState(DARUL_IFTA_CATEGORIES[2].nameBn);
  const [askerName, setAskerName] = useState("");
  const [askerPhone, setAskerPhone] = useState("");
  const [questionTitleBn, setQuestionTitleBn] = useState("");
  const [questionBodyBn, setQuestionBodyBn] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<SubmittedState | null>(null);
  const [copied, setCopied] = useState(false);

  const wordCount = countMultilingualWords(questionBodyBn);
  const isOverLimit = wordCount > FATWA_QUESTION_MAX_WORDS;

  async function handleCopyCode() {
    if (!submitted) return;
    try {
      await navigator.clipboard.writeText(submitted.trackingCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isSubmitting) return;

    setSubmitError(null);
    const validation = validateAskFatwaInput({
      category,
      askerName,
      askerPhone,
      questionTitleBn,
      questionBodyBn,
    });

    if (!validation.valid) {
      setFieldErrors(validation.errors as Record<string, string>);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/darul-ifta/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          askerName,
          askerPhone,
          questionTitleBn,
          questionBodyBn,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        fieldErrors?: Record<string, string>;
        trackingCode?: string;
        category?: string;
        hijriDateLabel?: string;
        stageLabelBn?: string;
      };

      if (!res.ok || !json.ok || !json.trackingCode) {
        if (json.fieldErrors) setFieldErrors(json.fieldErrors);
        setSubmitError(
          json.error ?? "প্রশ্ন দাখিল করতে সমস্যা হয়েছে; পুনরায় চেষ্টা করুন।"
        );
      } else {
        setSubmitted({
          trackingCode: json.trackingCode,
          category: json.category ?? category,
          hijriDateLabel: json.hijriDateLabel ?? "",
          stageLabelBn: json.stageLabelBn ?? "১. গৃহীত হয়েছে",
        });
        setQuestionTitleBn("");
        setQuestionBodyBn("");
      }
    } catch {
      setSubmitError("সার্ভারের সাথে সংযোগ বিচ্ছিন্ন হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      id="ask-question"
      aria-label="Ask a Mas'alah Form"
      className="scroll-mt-24 rounded-xl border border-[#E5E7EB] border-t-4 border-t-[#C59B38] bg-white p-5 sm:p-6 shadow-sm"
    >
      <div className="mb-4 flex items-center gap-2 border-b border-[#E5E7EB] pb-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF8E8] text-[#8A691B]">
          <Feather className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-bold text-[#1F2937]">
            নতুন মাসআলা জিজ্ঞাসা করুন
          </h2>
          <p className="font-ui text-xs text-[#4B5563]">
            Ask a Question (Confidential)
          </p>
        </div>
      </div>

      {submitted ? (
        <div className="space-y-4 rounded-xl border border-[#0B4631]/20 bg-[#EAF4EF] p-4">
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-[#0B4631]"
              aria-hidden="true"
            />
            <div>
              <h3 className="text-sm font-bold text-[#0B4631]">
                আপনার প্রশ্ন সফলভাবে গৃহীত হয়েছে!
              </h3>
              <p className="mt-0.5 text-xs text-[#4B5563]">
                {submitted.stageLabelBn} • {submitted.category}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-[#C59B38]/40 bg-white p-3 text-center">
            <p className="text-[11px] font-medium text-[#4B5563]">
              আপনার ট্র্যাকিং কোড (সংরক্ষণ করুন):
            </p>
            <p className="mt-1 font-ui text-lg font-bold tracking-wider text-[#0B4631]">
              {submitted.trackingCode}
            </p>
            <button
              type="button"
              onClick={handleCopyCode}
              className="mt-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F8F7F2] px-3.5 py-1.5 font-ui text-xs font-semibold text-[#1F2937] transition-colors hover:bg-[#EAF4EF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#0B4631]" aria-hidden="true" />
                  <span>কপি হয়েছে (Copied)</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>কোড কপি করুন (Copy Code)</span>
                </>
              )}
            </button>
          </div>

          <p className="text-xs leading-relaxed text-[#0B4631]">
            এসএমএস-এর মাধ্যমে আপনার মোবাইলেও ট্র্যাকিং কোড পাঠানো হয়েছে। নিচের ট্র্যাকার থেকে যেকোনো সময় অবস্থা জানতে পারবেন।
          </p>

          <button
            type="button"
            onClick={() => setSubmitted(null)}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-[#0B4631] bg-white px-4 py-2 text-xs font-semibold text-[#0B4631] transition-colors hover:bg-[#EAF4EF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
          >
            আরও একটি নতুন প্রশ্ন জিজ্ঞাসা করুন
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          {/* Category */}
          <div>
            <label
              htmlFor="ask-category"
              className="mb-1 block text-xs font-semibold text-[#4B5563]"
            >
              প্রশ্নের বিষয় নির্বাচন করুন *
            </label>
            <select
              id="ask-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs sm:text-sm font-medium text-[#1F2937] focus:border-[#0B4631] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
            >
              {DARUL_IFTA_CATEGORIES.map((cat) => (
                <option key={cat.key} value={cat.nameBn}>
                  {cat.nameBn} ({cat.nameEn})
                </option>
              ))}
            </select>
            {fieldErrors.category && (
              <p className="mt-1 text-[11px] text-red-600">{fieldErrors.category}</p>
            )}
          </div>

          {/* Asker Name (Optional) */}
          <div>
            <label
              htmlFor="ask-name"
              className="mb-1 block text-xs font-semibold text-[#4B5563]"
            >
              প্রশ্নকারীর নাম (ঐচ্ছিক) /{" "}
              <span className="font-ui">Asker Name (Optional)</span>
            </label>
            <input
              id="ask-name"
              type="text"
              value={askerName}
              onChange={(e) => setAskerName(e.target.value)}
              placeholder="যেমন: মুহাম্মাদ আব্দুর রহমান (নাম গোপন রাখতে ফাঁকা রাখুন)"
              className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs sm:text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
            />
            {fieldErrors.askerName && (
              <p className="mt-1 text-[11px] text-red-600">{fieldErrors.askerName}</p>
            )}
          </div>

          {/* Mobile Phone */}
          <div>
            <label
              htmlFor="ask-phone"
              className="mb-1 block text-xs font-semibold text-[#4B5563]"
            >
              মোবাইল নম্বর (এসএমএস ট্র্যাকিং কোডের জন্য) *
            </label>
            <input
              id="ask-phone"
              type="tel"
              value={askerPhone}
              onChange={(e) => setAskerPhone(e.target.value)}
              placeholder="+880 1712-345678"
              className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 font-ui text-xs sm:text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
            />
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#4B5563]">
              <ShieldCheck className="h-3 w-3 text-[#0B4631]" aria-hidden="true" />
              <span>নম্বরটি কখনোই জনসমক্ষে প্রকাশ করা হবে না।</span>
            </p>
            {fieldErrors.askerPhone && (
              <p className="mt-0.5 text-[11px] text-red-600">{fieldErrors.askerPhone}</p>
            )}
          </div>

          {/* Question Title */}
          <div>
            <label
              htmlFor="ask-title"
              className="mb-1 block text-xs font-semibold text-[#4B5563]"
            >
              মাসআলার সংক্ষিপ্ত শিরোনাম * /{" "}
              <span className="font-ui">Question Title</span>
            </label>
            <input
              id="ask-title"
              type="text"
              value={questionTitleBn}
              onChange={(e) => setQuestionTitleBn(e.target.value)}
              placeholder="যেমন: অনলাইন ব্যবসার অগ্রিম লেনদেন সংক্রান্ত মাসআলা"
              className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs sm:text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
            />
            {fieldErrors.questionTitleBn && (
              <p className="mt-1 text-[11px] text-red-600">
                {fieldErrors.questionTitleBn}
              </p>
            )}
          </div>

          {/* Question Details with 500-word counter */}
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label
                htmlFor="ask-body"
                className="text-xs font-semibold text-[#4B5563]"
              >
                প্রশ্নের বিবরণ (সর্বোচ্চ ৫০০ শব্দ) *
              </label>
              <span
                className={`font-ui text-[11px] font-semibold ${
                  isOverLimit ? "text-red-600" : "text-[#4B5563]"
                }`}
              >
                {toBanglaDigits(wordCount)} / ৫০০ শব্দ
              </span>
            </div>
            <textarea
              id="ask-body"
              rows={4}
              value={questionBodyBn}
              onChange={(e) => setQuestionBodyBn(e.target.value)}
              placeholder="আপনার মাসআলা বা প্রশ্নটি বিস্তারিত ও স্পষ্টভাবে লিখুন..."
              className="w-full rounded-lg border border-[#E5E7EB] bg-white p-3 text-xs sm:text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
            />
            {fieldErrors.questionBodyBn && (
              <p className="mt-1 text-[11px] text-red-600">
                {fieldErrors.questionBodyBn}
              </p>
            )}
          </div>

          {submitError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {submitError}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting || isOverLimit}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B4631] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#073323] disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>জমা দেওয়া হচ্ছে...</span>
              </>
            ) : (
              <>
                <span>প্রশ্ন জমা দিন</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="font-ui text-xs opacity-90">(Submit Question)</span>
              </>
            )}
          </button>
        </form>
      )}
    </section>
  );
}
