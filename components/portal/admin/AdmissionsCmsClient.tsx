"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Megaphone,
  Pin,
  Search,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { toBanglaDigits } from "@/lib/hijri";
import { NOTICE_CATEGORIES } from "@/lib/notices/queries";

export interface AdminAdmissionItem {
  id: string;
  rollNumber: string;
  hijriSession: string;
  studentNameBn: string;
  studentNameEn: string;
  departmentNameBn: string;
  residentialType: "ABASHIK_BOARDING" | "ONABASHIK_DAY";
  guardianName: string;
  maskedGuardianPhone: string;
  previousMadrasa: string | null;
  status: "PENDING_EXAM" | "ADMITTED" | "REJECTED";
  createdAtIso: string;
}

export interface AdminNoticeItem {
  id: string;
  titleBn: string;
  summaryBn: string;
  category: string;
  hijriDateLabel: string;
  pdfUrl: string | null;
  isPinned: boolean;
  publishedAtIso: string;
}

export interface AdminLibraryItem {
  id: string;
  type: "KITAB_PDF" | "YOUTUBE_BAYAN";
  titleBn: string;
  authorOrSpeaker: string;
  resourceUrl: string;
  metaLabel: string | null;
  createdAtIso: string;
}

interface AdmissionsCmsClientProps {
  initialAdmissions: AdminAdmissionItem[];
  initialNotices: AdminNoticeItem[];
  initialLibraryItems: AdminLibraryItem[];
}

export function AdmissionsCmsClient({
  initialAdmissions,
  initialNotices,
  initialLibraryItems,
}: AdmissionsCmsClientProps) {
  const [workspaceTab, setWorkspaceTab] = useState<"ADMISSIONS" | "CMS">(
    "ADMISSIONS"
  );
  const [admissions, setAdmissions] =
    useState<AdminAdmissionItem[]>(initialAdmissions);
  const [notices, setNotices] = useState<AdminNoticeItem[]>(initialNotices);
  const [libraryItems, setLibraryItems] =
    useState<AdminLibraryItem[]>(initialLibraryItems);

  // Admissions queue filters
  const [statusFilter, setStatusFilter] = useState<
    "PENDING_EXAM" | "ADMITTED" | "REJECTED"
  >("PENDING_EXAM");
  const [searchQuery, setSearchQuery] = useState("");
  const [decidingId, setDecidingId] = useState<string | null>(null);

  // CMS Right Card state
  const [publishMode, setPublishMode] = useState<"NOTICE" | "LIBRARY">("NOTICE");
  const [noticeCategory, setNoticeCategory] = useState("ভর্তি ও পরীক্ষা");
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeSummary, setNoticeSummary] = useState("");
  const [noticePdfUrl, setNoticePdfUrl] = useState("");
  const [noticePinned, setNoticePinned] = useState(false);

  const [libType, setLibType] = useState<"KITAB_PDF" | "YOUTUBE_BAYAN">(
    "KITAB_PDF"
  );
  const [libTitle, setLibTitle] = useState("");
  const [libAuthor, setLibAuthor] = useState("");
  const [libResourceUrl, setLibResourceUrl] = useState("");
  const [libMetaLabel, setLibMetaLabel] = useState("");

  const [isPublishing, setIsPublishing] = useState(false);
  const [cmsActionId, setCmsActionId] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const counts = useMemo(() => {
    let pending = 0;
    let admitted = 0;
    let rejected = 0;
    for (const app of admissions) {
      if (app.status === "PENDING_EXAM") pending += 1;
      else if (app.status === "ADMITTED") admitted += 1;
      else rejected += 1;
    }
    return { pending, admitted, rejected };
  }, [admissions]);

  const filteredAdmissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return admissions.filter((app) => {
      if (app.status !== statusFilter) return false;
      if (!q) return true;
      return (
        app.studentNameBn.toLowerCase().includes(q) ||
        app.studentNameEn.toLowerCase().includes(q) ||
        app.rollNumber.toLowerCase().includes(q) ||
        app.guardianName.toLowerCase().includes(q) ||
        app.departmentNameBn.toLowerCase().includes(q)
      );
    });
  }, [admissions, statusFilter, searchQuery]);

  async function handleAdmissionDecision(
    app: AdminAdmissionItem,
    decision: "ADMIT" | "REJECT"
  ) {
    if (decidingId) return;
    setFeedback(null);
    setDecidingId(app.id);

    try {
      const res = await fetch(`/api/portal/admin/admissions/${app.id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setFeedback({
          type: "error",
          text: json.error ?? "ভর্তি সিদ্ধান্ত প্রক্রিয়া সম্পন্ন হয়নি।",
        });
        return;
      }

      setAdmissions((prev) =>
        prev.map((row) =>
          row.id === app.id ? { ...row, status: json.status } : row
        )
      );
      setFeedback({
        type: "success",
        text: json.messageBn ?? "সিদ্ধান্ত সফলভাবে সংরক্ষিত হয়েছে।",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "সার্ভার সংযোগ ত্রুটি। পুনরায় চেষ্টা করুন।",
      });
    } finally {
      setDecidingId(null);
    }
  }

  async function handlePublishNotice(e: React.FormEvent) {
    e.preventDefault();
    if (isPublishing) return;
    setFeedback(null);
    setIsPublishing(true);

    try {
      const res = await fetch("/api/portal/admin/notices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: noticeCategory,
          titleBn: noticeTitle,
          summaryBn: noticeSummary,
          pdfUrl: noticePdfUrl.trim() || undefined,
          isPinned: noticePinned,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setFeedback({
          type: "error",
          text: json.error ?? "নোটিশ প্রকাশ করা সম্ভব হয়নি।",
        });
        return;
      }

      setNotices((prev) => [json.notice, ...prev]);
      setNoticeTitle("");
      setNoticeSummary("");
      setNoticePdfUrl("");
      setNoticePinned(false);
      setFeedback({
        type: "success",
        text: json.messageBn ?? "নতুন নোটিশ সফলভাবে প্রকাশ করা হয়েছে।",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "সার্ভার সংযোগ ত্রুটি। পুনরায় চেষ্টা করুন।",
      });
    } finally {
      setIsPublishing(false);
    }
  }

  async function handlePublishLibrary(e: React.FormEvent) {
    e.preventDefault();
    if (isPublishing) return;
    setFeedback(null);
    setIsPublishing(true);

    try {
      const res = await fetch("/api/portal/admin/library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: libType,
          titleBn: libTitle,
          authorOrSpeaker: libAuthor,
          resourceUrl: libResourceUrl,
          metaLabel: libMetaLabel.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setFeedback({
          type: "error",
          text: json.error ?? "লাইব্রেরি আইটেম প্রকাশ করা সম্ভব হয়নি।",
        });
        return;
      }

      setLibraryItems((prev) => [json.item, ...prev]);
      setLibTitle("");
      setLibAuthor("");
      setLibResourceUrl("");
      setLibMetaLabel("");
      setFeedback({
        type: "success",
        text: json.messageBn ?? "লাইব্রেরি আইটেম সফলভাবে প্রকাশ করা হয়েছে।",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "সার্ভার সংযোগ ত্রুটি। পুনরায় চেষ্টা করুন।",
      });
    } finally {
      setIsPublishing(false);
    }
  }

  async function handleToggleNoticePin(notice: AdminNoticeItem) {
    if (cmsActionId) return;
    setFeedback(null);
    setCmsActionId(notice.id);
    try {
      const res = await fetch(`/api/portal/admin/notices/${notice.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPinned: !notice.isPinned }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setFeedback({
          type: "error",
          text: json.error ?? "পিন স্ট্যাটাস পরিবর্তন করা যায়নি।",
        });
        return;
      }
      setNotices((prev) =>
        prev.map((n) => (n.id === notice.id ? json.notice : n))
      );
      setFeedback({
        type: "success",
        text: json.notice.isPinned
          ? "নোটিশটি শীর্ষে পিন করা হয়েছে।"
          : "নোটিশের পিন সরানো হয়েছে।",
      });
    } catch {
      setFeedback({ type: "error", text: "সার্ভার সংযোগে সমস্যা হয়েছে।" });
    } finally {
      setCmsActionId(null);
    }
  }

  async function handleDeleteNotice(id: string) {
    if (cmsActionId) return;
    setFeedback(null);
    setCmsActionId(id);
    try {
      const res = await fetch(`/api/portal/admin/notices/${id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setFeedback({
          type: "error",
          text: json.error ?? "নোটিশ অপসারণ করা যায়নি।",
        });
        return;
      }
      setNotices((prev) => prev.filter((n) => n.id !== id));
      setFeedback({
        type: "success",
        text: json.messageBn ?? "নোটিশ অপসারণ করা হয়েছে।",
      });
    } catch {
      setFeedback({ type: "error", text: "সার্ভার সংযোগে সমস্যা হয়েছে।" });
    } finally {
      setCmsActionId(null);
    }
  }

  async function handleDeleteLibraryItem(id: string) {
    if (cmsActionId) return;
    setFeedback(null);
    setCmsActionId(id);
    try {
      const res = await fetch(`/api/portal/admin/library/${id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setFeedback({
          type: "error",
          text: json.error ?? "আইটেম অপসারণ করা যায়নি।",
        });
        return;
      }
      setLibraryItems((prev) => prev.filter((item) => item.id !== id));
      setFeedback({
        type: "success",
        text: json.messageBn ?? "লাইব্রেরি আইটেম অপসারণ করা হয়েছে।",
      });
    } catch {
      setFeedback({ type: "error", text: "সার্ভার সংযোগে সমস্যা হয়েছে।" });
    } finally {
      setCmsActionId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Switcher Bar */}
      <div className="inline-flex flex-wrap gap-2 rounded-full border border-[#E5E7EB] bg-white p-1.5 shadow-xs">
        <button
          type="button"
          onClick={() => setWorkspaceTab("ADMISSIONS")}
          className={`min-h-[40px] rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
            workspaceTab === "ADMISSIONS"
              ? "bg-[#0B4631] text-white"
              : "text-[#4B5563] hover:bg-[#EAF4EF]"
          }`}
        >
          ভর্তি আবেদন অনুমোদন (Admission Queue —{" "}
          {toBanglaDigits(counts.pending)})
        </button>
        <button
          type="button"
          onClick={() => setWorkspaceTab("CMS")}
          className={`min-h-[40px] rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
            workspaceTab === "CMS"
              ? "bg-[#0B4631] text-white"
              : "text-[#4B5563] hover:bg-[#EAF4EF]"
          }`}
        >
          নোটিশ ও ডিজিটাল লাইব্রেরি CMS (Notices & Library)
        </button>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === "error"
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-[#0B4631]/25 bg-[#EAF4EF] text-[#0B4631]"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* 60/40 Split Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Panel (7/12) */}
        <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-sm lg:col-span-7">
          {workspaceTab === "ADMISSIONS" ? (
            <>
              <div className="mb-4 flex items-center gap-2">
                <ClipboardList
                  className="h-4 w-4 text-[#0B4631]"
                  aria-hidden="true"
                />
                <h2 className="text-sm font-bold text-[#1F2937]">
                  অনলাইন ভর্তি আবেদন তালিকা • Online Admission Applications
                </h2>
              </div>

              {/* Filters & Search */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setStatusFilter("PENDING_EXAM")}
                    className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      statusFilter === "PENDING_EXAM"
                        ? "bg-[#0B4631] text-white"
                        : "border border-[#E5E7EB] bg-[#F8F7F2] text-[#4B5563]"
                    }`}
                  >
                    পরীক্ষার অপেক্ষায় / Pending ({toBanglaDigits(counts.pending)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter("ADMITTED")}
                    className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      statusFilter === "ADMITTED"
                        ? "bg-[#0B4631] text-white"
                        : "border border-[#E5E7EB] bg-[#F8F7F2] text-[#4B5563]"
                    }`}
                  >
                    ভর্তি অনুমোদিত / Admitted ({toBanglaDigits(counts.admitted)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter("REJECTED")}
                    className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      statusFilter === "REJECTED"
                        ? "bg-[#0B4631] text-white"
                        : "border border-[#E5E7EB] bg-[#F8F7F2] text-[#4B5563]"
                    }`}
                  >
                    বাতিল / Rejected ({toBanglaDigits(counts.rejected)})
                  </button>
                </div>

                <div className="relative w-full sm:w-52">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="শিক্ষার্থী / রোল খুঁজুন..."
                    className="min-h-[40px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 pl-8 pr-3 text-xs text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Applications Queue */}
              <div className="space-y-3">
                {filteredAdmissions.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8F7F2]/60 py-10 text-center text-xs text-[#6B7280]">
                    এই বিভাগে কোনো ভর্তি আবেদন পাওয়া যায়নি।
                  </p>
                ) : (
                  filteredAdmissions.map((app) => (
                    <div
                      key={app.id}
                      className="flex flex-col justify-between gap-4 rounded-xl border border-[#E5E7EB] bg-[#F8F7F2]/35 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex rounded-md bg-[#0B4631] px-2.5 py-0.5 font-ui text-[11px] font-bold text-white">
                            {app.rollNumber}
                          </span>
                          <h3 className="text-sm font-bold text-[#1F2937]">
                            {app.studentNameBn}
                          </h3>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5563]">
                          <span>{app.departmentNameBn}</span>
                          <span>•</span>
                          <span className="inline-flex rounded-full bg-[#EAF4EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B4631]">
                            {app.residentialType === "ABASHIK_BOARDING"
                              ? "আবাসিক (Residential)"
                              : "অনাবাসিক (Day-Scholar)"}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#4B5563]">
                          অভিভাবক: {app.guardianName} •{" "}
                          <span className="font-ui">
                            {app.maskedGuardianPhone}
                          </span>{" "}
                          • শিক্ষাবর্ষ: {app.hijriSession}
                        </p>
                      </div>

                      {app.status === "PENDING_EXAM" ? (
                        <div className="flex shrink-0 flex-col gap-2 sm:w-52">
                          <button
                            type="button"
                            disabled={decidingId === app.id}
                            onClick={() =>
                              handleAdmissionDecision(app, "ADMIT")
                            }
                            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[#0B4631] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#073323] disabled:opacity-60"
                          >
                            {decidingId === app.id ? (
                              <Loader2
                                className="h-3.5 w-3.5 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>ভর্তি অনুমোদন ও অ্যাকাউন্ট তৈরি ✓</span>
                          </button>
                          <button
                            type="button"
                            disabled={decidingId === app.id}
                            onClick={() =>
                              handleAdmissionDecision(app, "REJECT")
                            }
                            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>বাতিল (Reject)</span>
                          </button>
                        </div>
                      ) : (
                        <span
                          className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-semibold ${
                            app.status === "ADMITTED"
                              ? "bg-[#EAF4EF] text-[#0B4631]"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {app.status === "ADMITTED"
                            ? "ভর্তি অনুমোদিত ✓"
                            : "বাতিলকৃত"}
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            <div className="space-y-6">
              {/* Published Notices Management */}
              <div>
                <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#1F2937]">
                  <Megaphone
                    className="h-4 w-4 text-[#0B4631]"
                    aria-hidden="true"
                  />
                  <span>প্রকাশিত নোটিশ তালিকা ({toBanglaDigits(notices.length)})</span>
                </h2>
                <div className="space-y-2.5">
                  {notices.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#6B7280]">
                      কোনো প্রকাশিত নোটিশ নেই।
                    </p>
                  ) : (
                    notices.map((notice) => (
                      <div
                        key={notice.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#F8F7F2]/40 p-3.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {notice.isPinned && (
                              <span className="rounded-full bg-[#FDF8E8] px-2 py-0.5 text-[10px] font-bold text-[#8A691B]">
                                পিনকৃত (Pinned)
                              </span>
                            )}
                            <span className="rounded-full bg-[#EAF4EF] px-2 py-0.5 text-[10px] font-semibold text-[#0B4631]">
                              {notice.category}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-bold text-[#1F2937]">
                            {notice.titleBn}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#4B5563]">
                            {notice.hijriDateLabel}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={cmsActionId === notice.id}
                            onClick={() => handleToggleNoticePin(notice)}
                            className={`inline-flex min-h-[38px] items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                              notice.isPinned
                                ? "border-[#C59B38] bg-[#FDF8E8] text-[#8A691B]"
                                : "border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#EAF4EF]"
                            }`}
                          >
                            <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{notice.isPinned ? "Unpin" : "Pin"}</span>
                          </button>
                          <button
                            type="button"
                            disabled={cmsActionId === notice.id}
                            onClick={() => handleDeleteNotice(notice.id)}
                            aria-label="নোটিশ মুছুন"
                            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>মুছুন</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Digital Library Items Management */}
              <div className="border-t border-[#E5E7EB] pt-5">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#1F2937]">
                  <BookOpen
                    className="h-4 w-4 text-[#0B4631]"
                    aria-hidden="true"
                  />
                  <span>
                    ডিজিটাল কুতুবখানা ও বয়ান তালিকা (
                    {toBanglaDigits(libraryItems.length)})
                  </span>
                </h2>
                <div className="space-y-2.5">
                  {libraryItems.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#6B7280]">
                      কোনো ডিজিটাল লাইব্রেরি আইটেম নেই।
                    </p>
                  ) : (
                    libraryItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white p-3.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            {item.type === "YOUTUBE_BAYAN" ? (
                              <Video
                                className="h-3.5 w-3.5 text-[#C59B38]"
                                aria-hidden="true"
                              />
                            ) : (
                              <BookOpen
                                className="h-3.5 w-3.5 text-[#0B4631]"
                                aria-hidden="true"
                              />
                            )}
                            <span className="font-ui text-[10px] font-semibold text-[#4B5563]">
                              {item.type === "YOUTUBE_BAYAN"
                                ? "Bayan Video"
                                : "Kitab PDF"}
                            </span>
                            {item.metaLabel && (
                              <span className="rounded-full bg-[#F8F7F2] px-2 py-0.5 font-ui text-[10px] text-[#4B5563]">
                                {item.metaLabel}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs font-bold text-[#1F2937]">
                            {item.titleBn}
                          </p>
                          <p className="text-[11px] text-[#4B5563]">
                            {item.authorOrSpeaker}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={cmsActionId === item.id}
                          onClick={() => handleDeleteLibraryItem(item.id)}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>মুছুন</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Right Gold-Bordered CMS Publisher Card (5/12) */}
        <section className="rounded-xl border border-[#E5E7EB] border-t-4 border-t-[#C59B38] bg-white p-5 shadow-sm lg:col-span-5">
          <div className="mb-4 flex items-center gap-2 border-b border-[#E5E7EB] pb-3">
            <Megaphone className="h-4 w-4 text-[#0B4631]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[#1F2937]">
              নতুন নোটিশ বা কিতাব/বয়ান প্রকাশ করুন • Publish Notice & Digital
              Library
            </h2>
          </div>

          {/* Toggle Pills */}
          <div className="mb-4 grid grid-cols-2 rounded-lg bg-[#F8F7F2] p-1">
            <button
              type="button"
              onClick={() => setPublishMode("NOTICE")}
              className={`min-h-[40px] rounded-md text-xs font-semibold transition-colors ${
                publishMode === "NOTICE"
                  ? "bg-[#0B4631] text-white shadow-xs"
                  : "text-[#4B5563] hover:text-[#1F2937]"
              }`}
            >
              নোটিশ প্রকাশ (Notice)
            </button>
            <button
              type="button"
              onClick={() => setPublishMode("LIBRARY")}
              className={`min-h-[40px] rounded-md text-xs font-semibold transition-colors ${
                publishMode === "LIBRARY"
                  ? "bg-[#0B4631] text-white shadow-xs"
                  : "text-[#4B5563] hover:text-[#1F2937]"
              }`}
            >
              কিতাব PDF / বয়ান (Library)
            </button>
          </div>

          {publishMode === "NOTICE" ? (
            <form onSubmit={handlePublishNotice} className="space-y-3.5">
              <div>
                <label
                  htmlFor="cms-notice-cat"
                  className="mb-1 block text-xs font-semibold text-[#1F2937]"
                >
                  ক্যাটাগরি / Category <span className="text-red-600">*</span>
                </label>
                <select
                  id="cms-notice-cat"
                  value={noticeCategory}
                  onChange={(e) => setNoticeCategory(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 px-3 text-xs font-medium text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none"
                >
                  {NOTICE_CATEGORIES.filter((c) => c.key !== "ALL").map(
                    (cat) => (
                      <option key={cat.key} value={cat.labelBn}>
                        {cat.labelBn} ({cat.labelEn})
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label
                  htmlFor="cms-notice-title"
                  className="mb-1 block text-xs font-semibold text-[#1F2937]"
                >
                  শিরোনাম / Notice Title <span className="text-red-600">*</span>
                </label>
                <input
                  id="cms-notice-title"
                  type="text"
                  required
                  value={noticeTitle}
                  onChange={(e) => setNoticeTitle(e.target.value)}
                  placeholder="১৪৪৮ হিজরি শিক্ষাবর্ষের হিফজ ও কিতাবখানা বিভাগের ভর্তি বিজ্ঞপ্তি"
                  className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 px-3 text-xs text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cms-notice-summary"
                  className="mb-1 block text-xs font-semibold text-[#1F2937]"
                >
                  সারসংক্ষেপ ও বিবরণ / Summary & Content{" "}
                  <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="cms-notice-summary"
                  rows={4}
                  required
                  value={noticeSummary}
                  onChange={(e) => setNoticeSummary(e.target.value)}
                  placeholder="সম্মানিত অভিভাবক ও ভর্তিচ্ছু শিক্ষার্থীদের জানানো যাচ্ছে যে..."
                  className="w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 p-3 text-xs text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cms-notice-pdf"
                  className="mb-1 block text-xs font-semibold text-[#1F2937]"
                >
                  পিডিএফ লিংক (PDF URL — ঐচ্ছিক)
                </label>
                <input
                  id="cms-notice-pdf"
                  type="text"
                  value={noticePdfUrl}
                  onChange={(e) => setNoticePdfUrl(e.target.value)}
                  placeholder="https://jamiamadrasa.edu.bd/notices/admission-1448.pdf"
                  className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 px-3 font-ui text-xs text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/50 px-3 py-2.5">
                <span className="text-xs font-semibold text-[#1F2937]">
                  পিন টু টপ নোটিফিকেশন (Pin to Top Notification)
                </span>
                <input
                  type="checkbox"
                  checked={noticePinned}
                  onChange={(e) => setNoticePinned(e.target.checked)}
                  className="h-4 w-4 accent-[#0B4631]"
                />
              </label>

              <button
                type="submit"
                disabled={isPublishing}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B4631] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#073323] disabled:opacity-60"
              >
                {isPublishing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>প্রকাশ হচ্ছে...</span>
                  </>
                ) : (
                  <span>পাবলিক সাইটে প্রকাশ করুন → (Publish Live)</span>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handlePublishLibrary} className="space-y-3.5">
              <div>
                <label
                  htmlFor="cms-lib-type"
                  className="mb-1 block text-xs font-semibold text-[#1F2937]"
                >
                  আইটেমের ধরন / Resource Type{" "}
                  <span className="text-red-600">*</span>
                </label>
                <select
                  id="cms-lib-type"
                  value={libType}
                  onChange={(e) =>
                    setLibType(
                      e.target.value as "KITAB_PDF" | "YOUTUBE_BAYAN"
                    )
                  }
                  className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 px-3 text-xs font-medium text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none"
                >
                  <option value="KITAB_PDF">
                    কিতাব পিডিএফ / Islamic Kitab PDF
                  </option>
                  <option value="YOUTUBE_BAYAN">
                    ইসলাহী বয়ান / YouTube Bayan Video
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="cms-lib-title"
                  className="mb-1 block text-xs font-semibold text-[#1F2937]"
                >
                  শিরোনাম / Title <span className="text-red-600">*</span>
                </label>
                <input
                  id="cms-lib-title"
                  type="text"
                  required
                  value={libTitle}
                  onChange={(e) => setLibTitle(e.target.value)}
                  placeholder="যেমন: তালীমুল ইসলাম ও মাসায়েলে নামাজ"
                  className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 px-3 text-xs text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cms-lib-author"
                  className="mb-1 block text-xs font-semibold text-[#1F2937]"
                >
                  মুসান্নিফ / আলোচক / Author or Speaker{" "}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  id="cms-lib-author"
                  type="text"
                  required
                  value={libAuthor}
                  onChange={(e) => setLibAuthor(e.target.value)}
                  placeholder="যেমন: মুফতি কেফায়াতুল্লাহ (রহ.) / হযরত মুহতামিম দা.বা."
                  className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 px-3 text-xs text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cms-lib-url"
                  className="mb-1 block text-xs font-semibold text-[#1F2937]"
                >
                  {libType === "YOUTUBE_BAYAN"
                    ? "ইউটিউব ভিডিও লিংক / YouTube Watch URL *"
                    : "কিতাব পিডিএফ ইউআরএল / PDF Resource URL *"}
                </label>
                <input
                  id="cms-lib-url"
                  type="text"
                  required
                  value={libResourceUrl}
                  onChange={(e) => setLibResourceUrl(e.target.value)}
                  placeholder={
                    libType === "YOUTUBE_BAYAN"
                      ? "https://www.youtube.com/watch?v=aqz-KE-bpKQ"
                      : "https://jamiamadrasa.edu.bd/library/talimul-islam.pdf"
                  }
                  className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 px-3 font-ui text-xs text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cms-lib-meta"
                  className="mb-1 block text-xs font-semibold text-[#1F2937]"
                >
                  মেটা লেবেল / Size or Duration (ঐচ্ছিক)
                </label>
                <input
                  id="cms-lib-meta"
                  type="text"
                  value={libMetaLabel}
                  onChange={(e) => setLibMetaLabel(e.target.value)}
                  placeholder={
                    libType === "YOUTUBE_BAYAN" ? "৪৫ মিনিট" : "৪.২ MB PDF"
                  }
                  className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 px-3 text-xs text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isPublishing}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B4631] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#073323] disabled:opacity-60"
              >
                {isPublishing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>প্রকাশ হচ্ছে...</span>
                  </>
                ) : (
                  <span>ডিজিটাল লাইব্রেরিতে প্রকাশ করুন → (Publish Live)</span>
                )}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
