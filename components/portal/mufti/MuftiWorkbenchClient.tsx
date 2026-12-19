"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileDown,
  FilePenLine,
  Loader2,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Stamp,
} from "lucide-react";
import { toBanglaDigits } from "@/lib/hijri";
import { getFatwaStatusUiMeta } from "@/lib/portal/fatwa-workflow";
import type { MuftiWorkbenchFatwaDto } from "@/lib/portal/mufti-serializer";

interface MuftiWorkbenchClientProps {
  initialFatwas: MuftiWorkbenchFatwaDto[];
  currentUserId: string;
  currentUserRole: string;
  currentUserName: string;
}

type QueueTab = "AWAITING_SEAL" | "PENDING_DRAFT" | "PUBLISHED";

export function MuftiWorkbenchClient({
  initialFatwas,
  currentUserId,
  currentUserRole,
  currentUserName,
}: MuftiWorkbenchClientProps) {
  const [fatwas, setFatwas] = useState<MuftiWorkbenchFatwaDto[]>(initialFatwas);
  const [activeTab, setActiveTab] = useState<QueueTab>(() =>
    currentUserRole === "MUFTI_SANI" ? "PENDING_DRAFT" : "AWAITING_SEAL"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>(() => {
    const preferred =
      currentUserRole === "MUFTI_SANI"
        ? initialFatwas.find(
            (f) =>
              f.status === "INCOMING_QUESTION" ||
              f.status === "REVISION_REQUESTED"
          )
        : initialFatwas.find((f) => f.status === "DRAFTED_BY_MUFTI_SANI");
    return preferred?.id ?? initialFatwas[0]?.id ?? "";
  });

  const activeFatwa =
    fatwas.find((f) => f.id === selectedId) ?? fatwas[0] ?? null;

  const [answerDraft, setAnswerDraft] = useState(
    activeFatwa?.answerBodyBn ?? ""
  );
  const [hawalaDraft, setHawalaDraft] = useState(
    activeFatwa?.arabicHawalaRtl ?? ""
  );
  const [showRtlPreview, setShowRtlPreview] = useState(false);
  const [showRevisionForm, setShowRevisionForm] = useState(false);
  const [revisionNoteInput, setRevisionNoteInput] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function selectFatwa(item: MuftiWorkbenchFatwaDto) {
    setSelectedId(item.id);
    setAnswerDraft(item.answerBodyBn);
    setHawalaDraft(item.arabicHawalaRtl);
    setShowRevisionForm(false);
    setRevisionNoteInput("");
    setFeedback(null);
  }

  const tabCounts = useMemo(() => {
    let awaitingSeal = 0;
    let pendingDraft = 0;
    let published = 0;
    for (const f of fatwas) {
      if (f.status === "DRAFTED_BY_MUFTI_SANI") awaitingSeal++;
      else if (
        f.status === "INCOMING_QUESTION" ||
        f.status === "REVISION_REQUESTED"
      )
        pendingDraft++;
      else if (f.status === "PUBLISHED_WITH_SEAL") published++;
    }
    return { awaitingSeal, pendingDraft, published };
  }, [fatwas]);

  const queueItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return fatwas.filter((f) => {
      if (activeTab === "AWAITING_SEAL" && f.status !== "DRAFTED_BY_MUFTI_SANI")
        return false;
      if (
        activeTab === "PENDING_DRAFT" &&
        f.status !== "INCOMING_QUESTION" &&
        f.status !== "REVISION_REQUESTED"
      )
        return false;
      if (activeTab === "PUBLISHED" && f.status !== "PUBLISHED_WITH_SEAL")
        return false;

      if (!q) return true;
      return (
        f.fatwaNumber.toLowerCase().includes(q) ||
        f.trackingCode.toLowerCase().includes(q) ||
        f.questionTitleBn.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
      );
    });
  }, [fatwas, activeTab, searchQuery]);

  async function handleMuftiSaniSubmitDraft() {
    if (!activeFatwa || isSubmitting) return;
    setFeedback(null);
    setIsSubmitting(true);

    try {
      const res = await fetch(
        `/api/portal/mufti/fatwa/${encodeURIComponent(activeFatwa.id)}/draft`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            answerBodyBn: answerDraft,
            arabicHawalaRtl: hawalaDraft,
          }),
        }
      );
      const json = (await res.json()) as {
        ok?: boolean;
        status?: string;
        makerId?: string;
        makerNameBn?: string;
        answerBodyBn?: string;
        arabicHawalaRtl?: string;
        error?: string;
      };

      if (!res.ok || !json.ok) {
        setFeedback({
          type: "error",
          text: json.error ?? "খসড়া জমা দিতে সমস্যা হয়েছে।",
        });
      } else {
        setFatwas((prev) =>
          prev.map((item) =>
            item.id === activeFatwa.id
              ? {
                  ...item,
                  status: "DRAFTED_BY_MUFTI_SANI",
                  statusMeta: getFatwaStatusUiMeta("DRAFTED_BY_MUFTI_SANI"),
                  makerId: json.makerId ?? currentUserId,
                  makerNameBn: json.makerNameBn ?? currentUserName,
                  answerBodyBn: json.answerBodyBn ?? answerDraft,
                  arabicHawalaRtl: json.arabicHawalaRtl ?? hawalaDraft,
                  revisionNote: null,
                }
              : item
          )
        );
        setActiveTab("AWAITING_SEAL");
        setFeedback({
          type: "success",
          text: "খসড়া সংরক্ষিত হয়েছে এবং প্রধান মুফতির ডিজিটাল সিলের জন্য পাঠানো হয়েছে।",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "সার্ভারের সাথে সংযোগ বিচ্ছিন্ন হয়েছে। আবার চেষ্টা করুন।",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleChiefMuftiReview(
    action: "PUBLISH_WITH_SEAL" | "REQUEST_REVISION"
  ) {
    if (!activeFatwa || isSubmitting) return;
    setFeedback(null);
    setIsSubmitting(true);

    try {
      const res = await fetch(
        `/api/portal/mufti/fatwa/${encodeURIComponent(activeFatwa.id)}/review`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            answerBodyBn: answerDraft,
            arabicHawalaRtl: hawalaDraft,
            ...(action === "REQUEST_REVISION"
              ? { revisionNote: revisionNoteInput }
              : {}),
          }),
        }
      );

      const json = (await res.json()) as {
        ok?: boolean;
        status?: string;
        publishedAtIso?: string | null;
        checkerId?: string;
        checkerNameBn?: string;
        revisionNote?: string | null;
        error?: string;
      };

      if (!res.ok || !json.ok || !json.status) {
        setFeedback({
          type: "error",
          text: json.error ?? "পর্যালোচনা সিদ্ধান্ত সম্পন্ন করা যায়নি।",
        });
      } else {
        const nextStatus = json.status;
        setFatwas((prev) =>
          prev.map((item) =>
            item.id === activeFatwa.id
              ? {
                  ...item,
                  status: nextStatus,
                  statusMeta: getFatwaStatusUiMeta(nextStatus),
                  checkerId: json.checkerId ?? currentUserId,
                  checkerNameBn: json.checkerNameBn ?? currentUserName,
                  publishedAtIso: json.publishedAtIso ?? item.publishedAtIso,
                  answerBodyBn: answerDraft,
                  arabicHawalaRtl: hawalaDraft,
                  revisionNote: json.revisionNote ?? null,
                }
              : item
          )
        );
        setShowRevisionForm(false);
        setRevisionNoteInput("");
        setActiveTab(
          nextStatus === "PUBLISHED_WITH_SEAL" ? "PUBLISHED" : "PENDING_DRAFT"
        );
        setFeedback({
          type: "success",
          text:
            nextStatus === "PUBLISHED_WITH_SEAL"
              ? "প্রধান মুফতির ডিজিটাল সিল প্রদান ও ফতোয়াটি পাবলিক দারুল ইফতা আর্কাইভে প্রকাশিত হয়েছে।"
              : "সংশোধনের নির্দেশনাসহ ফতোয়াটি মুফতিয়ে সানীর নিকট ফেরত পাঠানো হয়েছে।",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "সার্ভার সংযোগ বিচ্ছিন্ন হয়েছে। আবার চেষ্টা করুন।",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const isMuftiSani = currentUserRole === "MUFTI_SANI";
  const isChiefMufti = currentUserRole === "CHIEF_MUFTI";

  const canMuftiSaniEdit =
    Boolean(activeFatwa) &&
    isMuftiSani &&
    (activeFatwa?.status === "INCOMING_QUESTION" ||
      activeFatwa?.status === "REVISION_REQUESTED");

  const canChiefMuftiReview =
    Boolean(activeFatwa) &&
    isChiefMufti &&
    activeFatwa?.status === "DRAFTED_BY_MUFTI_SANI";

  const isSelfSealBlocked =
    canChiefMuftiReview && activeFatwa?.makerId === currentUserId;

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
      {/* Left Queue Panel (32%) */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-4 sm:p-5 shadow-sm xl:col-span-4">
        <div className="border-b border-[#E5E7EB] pb-3.5">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#0B4631]">
            <BookOpen className="h-5 w-5 text-[#C59B38]" aria-hidden="true" />
            <span>আগত প্রশ্ন ও ফতোয়া তালিকা • Question Queue</span>
          </h2>
        </div>

        {/* Queue Status Tabs */}
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab("AWAITING_SEAL")}
            className={`min-h-[40px] rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === "AWAITING_SEAL"
                ? "bg-[#0B4631] text-white"
                : "border border-[#E5E7EB] bg-[#F8F7F2] text-[#4B5563] hover:bg-[#EAF4EF]"
            }`}
          >
            সিলের অপেক্ষায় ({toBanglaDigits(tabCounts.awaitingSeal)})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("PENDING_DRAFT")}
            className={`min-h-[40px] rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === "PENDING_DRAFT"
                ? "bg-[#0B4631] text-white"
                : "border border-[#E5E7EB] bg-[#F8F7F2] text-[#4B5563] hover:bg-[#EAF4EF]"
            }`}
          >
            নতুন ও সংশোধন ({toBanglaDigits(tabCounts.pendingDraft)})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("PUBLISHED")}
            className={`min-h-[40px] rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === "PUBLISHED"
                ? "bg-[#0B4631] text-white"
                : "border border-[#E5E7EB] bg-[#F8F7F2] text-[#4B5563] hover:bg-[#EAF4EF]"
            }`}
          >
            প্রকাশিত ({toBanglaDigits(tabCounts.published)})
          </button>
        </div>

        {/* Search Queue */}
        <div className="relative mt-3">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
            aria-hidden="true"
          />
          <label htmlFor="mufti-queue-search" className="sr-only">
            ফতোয়া খুঁজুন
          </label>
          <input
            id="mufti-queue-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ফতোয়া নং বা শিরোনাম খুঁজুন..."
            className="min-h-[42px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2] pl-9 pr-3 text-xs text-[#1F2937] focus:border-[#0B4631] focus:outline-none"
          />
        </div>

        {/* Cards */}
        <div className="mt-4 max-h-[640px] space-y-2.5 overflow-y-auto pr-0.5">
          {queueItems.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#E5E7EB] bg-[#F8F7F2] p-6 text-center text-xs text-[#4B5563]">
              এই তালিকায় কোনো ফতোয়া পাওয়া যায়নি।
            </div>
          ) : (
            queueItems.map((item) => {
              const isSelected = activeFatwa?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectFatwa(item)}
                  className={`w-full rounded-xl border p-3.5 text-left transition-all ${
                    isSelected
                      ? "border-[#0B4631] bg-[#EAF4EF]/65 ring-1 ring-[#0B4631]/25 shadow-xs"
                      : "border-[#E5E7EB] bg-white hover:border-[#C59B38]/60 hover:bg-[#F8F7F2]/60"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-ui text-xs font-bold text-[#0B4631]">
                      ফতোয়া নং: {item.fatwaNumber}
                    </span>
                    <span className="rounded-full bg-[#FDF8E8] border border-[#C59B38]/35 px-2.5 py-0.5 text-[10px] font-semibold text-[#8A691B]">
                      {item.category}
                    </span>
                  </div>

                  <p className="mt-1.5 line-clamp-2 text-xs sm:text-sm font-bold text-[#1F2937]">
                    {item.questionTitleBn}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#4B5563]">
                    <span>{item.hijriDateLabel}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${item.statusMeta.badgeClasses}`}
                    >
                      {item.statusMeta.labelBn}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Right Editorial & Review Workspace (68%) */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-sm xl:col-span-8">
        <div className="border-b border-[#E5E7EB] pb-4">
          <h2 className="flex items-center gap-2 text-base sm:text-lg font-bold text-[#0B4631]">
            <FilePenLine className="h-5 w-5 text-[#C59B38]" aria-hidden="true" />
            <span>
              ফতোয়া পর্যালোচনা ও অনুমোদন • Fatwa Review &amp; Editorial Workspace
            </span>
          </h2>
        </div>

        {!activeFatwa ? (
          <div className="mt-6 rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8F7F2] p-10 text-center text-sm text-[#4B5563]">
            বাম দিকের তালিকা থেকে পর্যালোচনা বা খসড়ার জন্য একটি ফতোয়া নির্বাচন করুন।
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {/* 3-Step Maker-Checker Progress Bar */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div
                className={`rounded-lg border px-3.5 py-2.5 text-xs font-semibold ${
                  activeFatwa.statusMeta.step >= 1
                    ? "border-[#0B4631]/25 bg-[#EAF4EF] text-[#0B4631]"
                    : "border-[#E5E7EB] bg-[#F8F7F2] text-[#6B7280]"
                }`}
              >
                ১. মুফতি সানী খসড়া{" "}
                {activeFatwa.statusMeta.step >= 2 ? "✓" : ""}
              </div>

              <div
                className={`rounded-lg border px-3.5 py-2.5 text-xs font-semibold ${
                  activeFatwa.status === "DRAFTED_BY_MUFTI_SANI"
                    ? "border-[#C59B38] bg-[#C59B38] text-[#073323]"
                    : activeFatwa.statusMeta.step === 3
                      ? "border-[#0B4631]/25 bg-[#EAF4EF] text-[#0B4631]"
                      : "border-[#E5E7EB] bg-[#F8F7F2] text-[#6B7280]"
                }`}
              >
                ২. প্রধান মুফতি পর্যালোচনা{" "}
                {activeFatwa.status === "PUBLISHED_WITH_SEAL" ? "✓" : ""}
              </div>

              <div
                className={`rounded-lg border px-3.5 py-2.5 text-xs font-semibold ${
                  activeFatwa.status === "PUBLISHED_WITH_SEAL"
                    ? "border-[#0B4631] bg-[#0B4631] text-white"
                    : "border-[#E5E7EB] bg-[#F8F7F2] text-[#6B7280]"
                }`}
              >
                ৩. ডিজিটাল সিল ও প্রকাশ{" "}
                {activeFatwa.status === "PUBLISHED_WITH_SEAL" ? "✓" : ""}
              </div>
            </div>

            {/* Meta Strip */}
            <div className="flex flex-wrap gap-x-5 gap-y-1.5 rounded-lg border border-[#E5E7EB] bg-[#F8F7F2] px-4 py-2.5 text-xs text-[#4B5563]">
              <span>
                <strong className="text-[#1F2937]">ফতোয়া নং:</strong>{" "}
                <span className="font-ui">{activeFatwa.fatwaNumber}</span> (
                {activeFatwa.trackingCode})
              </span>
              <span>
                <strong className="text-[#1F2937]">ক্যাটাগরি:</strong>{" "}
                {activeFatwa.category} ({activeFatwa.categoryEn})
              </span>
              <span>
                <strong className="text-[#1F2937]">প্রশ্নকারী:</strong>{" "}
                {activeFatwa.askerLabelBn} ({activeFatwa.maskedAskerPhone})
              </span>
            </div>

            {feedback && (
              <div
                role={feedback.type === "error" ? "alert" : "status"}
                className={`flex items-start gap-2 rounded-lg border px-4 py-3 text-xs sm:text-sm font-medium ${
                  feedback.type === "success"
                    ? "border-[#0B4631]/25 bg-[#EAF4EF] text-[#0B4631]"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {feedback.type === "success" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            {/* Question Box */}
            <div className="rounded-xl border border-[#0B4631]/20 bg-[#EAF4EF]/60 p-4">
              <p className="text-xs font-bold text-[#0B4631]">
                প্রশ্ন / Question: {activeFatwa.questionTitleBn}
              </p>
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#1F2937]">
                {activeFatwa.questionBodyBn}
              </p>
            </div>

            {/* Revision Alert Banner if Chief Mufti requested revision */}
            {activeFatwa.status === "REVISION_REQUESTED" &&
              activeFatwa.revisionNote && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs sm:text-sm text-amber-900">
                  <p className="font-bold">
                    প্রধান মুফতির সংশোধন নির্দেশনা (Revision Note):
                  </p>
                  <p className="mt-1">{activeFatwa.revisionNote}</p>
                </div>
              )}

            {/* Editable / Read-only Bangla Answer */}
            <div>
              <label
                htmlFor="mufti-answer-bn"
                className="block text-xs sm:text-sm font-bold text-[#1F2937]"
              >
                উত্তর ও শরয়ী সমাধান / Shariah Ruling (বাংলা)
              </label>
              <textarea
                id="mufti-answer-bn"
                rows={5}
                value={answerDraft}
                onChange={(e) => setAnswerDraft(e.target.value)}
                readOnly={!canMuftiSaniEdit && !canChiefMuftiReview}
                placeholder="বিসমিল্লাহির রাহমানির রাহীম... শরয়ী দলীলসহ বিস্তারিত সমাধান লিখুন (কমপক্ষে ২০ অক্ষর)..."
                className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] bg-white p-3.5 text-xs sm:text-sm leading-relaxed text-[#1F2937] read-only:bg-[#F8F7F2] focus:border-[#0B4631] focus:outline-none"
              />
            </div>

            {/* RTL Arabic Kitab Hawala Box (Amiri font + dir="rtl") */}
            <div className="rounded-xl border border-[#C59B38]/60 bg-[#FDF8E8] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="mufti-arabic-hawala"
                  className="text-xs sm:text-sm font-bold text-[#0B4631]"
                >
                  কিতাবের হাওয়ালা ও শরয়ী প্রমাণ / Arabic Kitab Hawala (RTL Amiri Font)
                </label>

                <button
                  type="button"
                  onClick={() => setShowRtlPreview((v) => !v)}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#C59B38] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0B4631] hover:bg-[#EAF4EF]"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {showRtlPreview
                      ? "এডিটর দেখুন"
                      : "ফরম্যাটেড আরবি প্রিভিউ (RTL Preview)"}
                  </span>
                </button>
              </div>

              {showRtlPreview ? (
                <div
                  dir="rtl"
                  lang="ar"
                  className="font-arabic mt-2.5 min-h-[96px] rounded-lg border border-[#C59B38]/40 bg-white p-4 text-right text-lg leading-loose text-[#1F2937]"
                >
                  {hawalaDraft || "لم يتم إدخال الحوالة العربية بعد."}
                </div>
              ) : (
                <textarea
                  id="mufti-arabic-hawala"
                  dir="rtl"
                  lang="ar"
                  rows={3}
                  value={hawalaDraft}
                  onChange={(e) => setHawalaDraft(e.target.value)}
                  readOnly={!canMuftiSaniEdit && !canChiefMuftiReview}
                  placeholder="অধিকতর স্পষ্টতার জন্য আরবি মূল ইবারত ও কিতাবের উদ্ধৃতি (যেমন: الهداية / الفتاوى الهندية / رد المحتار)..."
                  className="font-arabic mt-2 w-full rounded-lg border border-[#C59B38]/45 bg-white/95 p-3.5 text-right text-base sm:text-lg leading-loose text-[#1F2937] read-only:bg-[#FDF8E8]/60 focus:border-[#0B4631] focus:outline-none"
                />
              )}
            </div>

            {/* Maker Attribution Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E5E7EB] bg-[#F8F7F2] px-4 py-2.5 text-xs text-[#4B5563]">
              <span>
                খসড়া প্রস্তুতকারক:{" "}
                <strong className="text-[#0B4631]">
                  {activeFatwa.makerNameBn ?? "এখনো খসড়া হয়নি"}
                </strong>
              </span>
              <span>তারিখ: {activeFatwa.hijriDateLabel}</span>
            </div>

            {/* Mandatory Revision Input Drawer (Chief Mufti) */}
            {showRevisionForm && canChiefMuftiReview && !isSelfSealBlocked && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
                <label
                  htmlFor="chief-revision-note"
                  className="block text-xs font-bold text-amber-900"
                >
                  সংশোধনের কারণ ও নির্দেশনা (Mandatory Revision Note) *
                </label>
                <textarea
                  id="chief-revision-note"
                  rows={2}
                  value={revisionNoteInput}
                  onChange={(e) => setRevisionNoteInput(e.target.value)}
                  placeholder="যেমন: রদ্দুল মুহতার বা ফতোয়ায়ে হিন্দিয়া থেকে অতিরিক্ত কিতাবের হাওয়ালা সংযোজন করুন..."
                  className="w-full rounded-lg border border-amber-300 bg-white p-2.5 text-xs text-[#1F2937] focus:border-[#0B4631] focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRevisionForm(false)}
                    className="min-h-[40px] rounded-lg border border-amber-300 bg-white px-3.5 text-xs font-semibold text-amber-900"
                  >
                    বাতিল
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleChiefMuftiReview("REQUEST_REVISION")}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-700 px-4 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
                  >
                    {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>নিশ্চিত করুন ও ফেরত পাঠান</span>
                  </button>
                </div>
              </div>
            )}

            {/* Role-Aware Action Footer */}
            {canMuftiSaniEdit && (
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleMuftiSaniSubmitDraft}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#0B4631] px-6 py-3 text-xs sm:text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#073323] disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FilePenLine className="h-4 w-4 text-[#C59B38]" />
                  )}
                  <span>
                    খসড়া সংরক্ষণ ও প্রধান মুফতির কাছে পাঠান • Submit Draft to Chief Mufti
                  </span>
                </button>
              </div>
            )}

            {isMuftiSani && activeFatwa.status === "DRAFTED_BY_MUFTI_SANI" && (
              <div className="flex items-center gap-2 rounded-xl border border-[#0B4631]/20 bg-[#EAF4EF] px-4 py-3 text-xs sm:text-sm font-medium text-[#0B4631]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>
                  খসড়া প্রস্তুত সম্পন্ন — মেকার-চেকার নীতি অনুযায়ী এখন প্রধান মুফতি (Chief Mufti) চূড়ান্ত সিল প্রদান করবেন।
                </span>
              </div>
            )}

            {isChiefMufti && isSelfSealBlocked && (
              <div className="flex items-center gap-2 rounded-xl border border-[#C59B38]/50 bg-[#FDF8E8] px-4 py-3 text-xs sm:text-sm font-medium text-[#8A691B]">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>
                  মেকার-চেকার সুরক্ষা: এই ফতোয়ার খসড়া আপনি নিজে প্রস্তুত করেছেন; নিজের খসড়ায় নিজে সিল দেওয়া অনুমোদিত নয়।
                </span>
              </div>
            )}

            {canChiefMuftiReview && !isSelfSealBlocked && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setShowRevisionForm((v) => !v)}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-[#C59B38] bg-[#FDF8E8] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#8A691B] transition-colors hover:bg-[#C59B38]/15 disabled:opacity-60"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>সংশোধন ফেরত পাঠান (Request Revision)</span>
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleChiefMuftiReview("PUBLISH_WITH_SEAL")}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#0B4631] px-6 py-3 text-xs sm:text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#073323] disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Stamp className="h-4 w-4 text-[#C59B38]" />
                  )}
                  <span>
                    প্রধান মুফতির ডিজিটাল সিল ও প্রকাশ করুন • Apply Chief Mufti Seal &amp; Publish Live
                  </span>
                </button>
              </div>
            )}

            {isChiefMufti &&
              (activeFatwa.status === "INCOMING_QUESTION" ||
                activeFatwa.status === "REVISION_REQUESTED") && (
                <div className="flex items-center gap-2 rounded-xl border border-[#C59B38]/40 bg-[#FDF8E8] px-4 py-3 text-xs sm:text-sm font-medium text-[#8A691B]">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>
                    মুফতিয়ে সানী কর্তৃক শরয়ী খসড়া প্রস্তুতির অপেক্ষায় — খসড়া জমা হলে আপনি পর্যালোচনা ও সিল প্রদান করতে পারবেন।
                  </span>
                </div>
              )}

            {activeFatwa.status === "PUBLISHED_WITH_SEAL" && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#0B4631]/25 bg-[#EAF4EF] px-4 py-3.5">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#0B4631]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    প্রধান মুফতি ({activeFatwa.checkerNameBn ?? "প্রধান মুফতি"}) কর্তৃক সিলমোহরসহ প্রকাশিত ✓
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/darul-ifta/${encodeURIComponent(activeFatwa.fatwaNumber)}`}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#0B4631]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B4631] hover:bg-[#EAF4EF]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>পাবলিক ফতোয়া দেখুন</span>
                  </Link>
                  <a
                    href={`/api/darul-ifta/${encodeURIComponent(activeFatwa.fatwaNumber)}/pdf`}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-[#0B4631] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#073323]"
                  >
                    <FileDown className="h-3.5 w-3.5 text-[#C59B38]" />
                    <span>PDF ↓</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
