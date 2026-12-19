"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  KeyRound,
  Link2,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { toBanglaDigits } from "@/lib/hijri";

export interface DirectoryUserItem {
  id: string;
  staffId: string | null;
  nameBn: string;
  maskedPhone: string;
  role: string;
  roleLabelBn: string;
  roleLabelEn: string;
  is2faEnabled: boolean;
  isActive: boolean;
  createdAtIso: string;
  linkedStudents: Array<{
    id: string;
    rollNumber: string;
    nameBn: string;
  }>;
}

export interface StudentLinkOption {
  id: string;
  rollNumber: string;
  nameBn: string;
  departmentNameBn: string;
}

interface UsersProvisioningClientProps {
  currentAdminId: string;
  initialUsers: DirectoryUserItem[];
  studentOptions: StudentLinkOption[];
}

type RoleFilterTab = "ALL" | "ADMIN" | "MUFTI" | "USTAD" | "GUARDIAN";

const SCHEMA_ROLES = [
  { value: "HIFZ_USTAD", label: "উস্তাদ / Hifz Ustad" },
  { value: "MUFTI_SANI", label: "মুফতি সানী / Mufti Sani" },
  { value: "CHIEF_MUFTI", label: "প্রধান মুফতি / Chief Mufti" },
  { value: "ACCOUNTANT", label: "হিসাবরক্ষক / Accountant" },
  { value: "GUARDIAN", label: "অভিভাবক / Guardian" },
  { value: "NAZIM_E_TALIMAT", label: "নাযেমে তালীমাত / Nazim-e-Talimat" },
  { value: "MUHTAMIM", label: "মুহতামিম / Muhtamim (Super Admin)" },
] as const;

function matchesFilterTab(role: string, tab: RoleFilterTab): boolean {
  switch (tab) {
    case "ADMIN":
      return (
        role === "MUHTAMIM" ||
        role === "NAZIM_E_TALIMAT" ||
        role === "ACCOUNTANT"
      );
    case "MUFTI":
      return role === "CHIEF_MUFTI" || role === "MUFTI_SANI";
    case "USTAD":
      return role === "HIFZ_USTAD";
    case "GUARDIAN":
      return role === "GUARDIAN";
    default:
      return true;
  }
}

function generateStrongTemporaryPassword(): string {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const all = letters + digits;
  const arr = new Uint32Array(12);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i += 1) {
      arr[i] = Math.floor(Math.random() * 10000);
    }
  }
  const chars = [
    letters[arr[0] % letters.length],
    digits[arr[1] % digits.length],
  ];
  for (let i = 2; i < 12; i += 1) {
    chars.push(all[arr[i] % all.length]);
  }
  return chars.join("");
}

export function UsersProvisioningClient({
  currentAdminId,
  initialUsers,
  studentOptions,
}: UsersProvisioningClientProps) {
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const [users, setUsers] = useState<DirectoryUserItem[]>(initialUsers);
  const [activeTab, setActiveTab] = useState<RoleFilterTab>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Create form state
  const [role, setRole] = useState<string>("HIFZ_USTAD");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [staffId, setStaffId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [linkedStudentId, setLinkedStudentId] = useState("");

  const [isCreating, setIsCreating] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const metrics = useMemo(() => {
    const staffCount = users.filter((u) => u.role !== "GUARDIAN").length;
    const guardianCount = users.filter((u) => u.role === "GUARDIAN").length;
    const twoFaCount = users.filter((u) => u.is2faEnabled).length;
    const linkedStudentCount = users.reduce(
      (acc, u) => acc + u.linkedStudents.length,
      0
    );
    return {
      staffCount,
      guardianCount,
      twoFaPercent:
        users.length > 0 ? Math.round((twoFaCount / users.length) * 100) : 100,
      linkedStudentCount,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (!matchesFilterTab(u.role, activeTab)) return false;
      if (!q) return true;
      return (
        u.nameBn.toLowerCase().includes(q) ||
        u.maskedPhone.toLowerCase().includes(q) ||
        (u.staffId ?? "").toLowerCase().includes(q) ||
        u.roleLabelBn.toLowerCase().includes(q) ||
        u.roleLabelEn.toLowerCase().includes(q)
      );
    });
  }, [users, activeTab, searchQuery]);

  async function handleToggleActive(target: DirectoryUserItem) {
    if (togglingId) return;
    setFeedback(null);
    setTogglingId(target.id);

    try {
      const res = await fetch(`/api/portal/admin/users/${target.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !target.isActive }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setFeedback({
          type: "error",
          text: json.error ?? "অ্যাকাউন্ট স্ট্যাটাস পরিবর্তন করা যায়নি।",
        });
        return;
      }

      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? json.user : u))
      );
      setFeedback({
        type: "success",
        text: json.messageBn ?? "স্ট্যাটাস সফলভাবে হালনাগাদ হয়েছে।",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "সার্ভার সংযোগে সমস্যা হয়েছে। পুনরায় চেষ্টা করুন।",
      });
    } finally {
      setTogglingId(null);
    }
  }

  async function handleCreateAccount(e: React.FormEvent) {
    e.preventDefault();
    if (isCreating) return;
    setFeedback(null);
    setIsCreating(true);

    try {
      const res = await fetch("/api/portal/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          name,
          phone,
          staffId: staffId.trim() || undefined,
          email: email.trim() || undefined,
          password,
          linkedStudentId: linkedStudentId || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setFeedback({
          type: "error",
          text: json.error ?? "নতুন অ্যাকাউন্ট তৈরি করা যায়নি।",
        });
        return;
      }

      setUsers((prev) => [json.user, ...prev]);
      setName("");
      setPhone("");
      setStaffId("");
      setEmail("");
      setPassword("");
      setLinkedStudentId("");
      setFeedback({
        type: "success",
        text:
          json.messageBn ??
          "নতুন অ্যাকাউন্ট তৈরি ও ২এফএ সক্রিয় করা হয়েছে।",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "নেটওয়ার্ক ত্রুটি ঘটেছে। কিছুক্ষণ পর আবার চেষ্টা করুন।",
      });
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#4B5563]">
            সকল অ্যাকাউন্ট বাধ্যতামূলক ২এফএ এবং আরবিএসি নীতিমালার আওতায় পরিচালিত
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            nameInputRef.current?.focus();
            nameInputRef.current?.scrollIntoView({
              behavior: "smooth",
              block: "center",
            });
          }}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B4631] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#073323]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>নতুন অ্যাকাউন্ট তৈরি করুন (Create Account)</span>
        </button>
      </div>

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FDF8E8] text-[#C59B38]">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-semibold text-[#4B5563]">
                মোট স্টাফ ও উস্তাদ • Total Staff & Ustad
              </p>
              <p className="font-ui text-2xl font-bold text-[#1F2937]">
                {toBanglaDigits(metrics.staffCount)}
              </p>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-[#6B7280]">
            উস্তাদ, মুফতি, হিসাবরক্ষক ও প্রশাসন
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FDF8E8] text-[#C59B38]">
              <UserCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-semibold text-[#4B5563]">
                নিবন্ধিত অভিভাবক • Registered Guardians
              </p>
              <p className="font-ui text-2xl font-bold text-[#1F2937]">
                {toBanglaDigits(metrics.guardianCount)}
              </p>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-[#6B7280]">
            সক্রিয় পোর্টাল অভিভাবক অ্যাকাউন্ট
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF4EF] text-[#0B4631]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-semibold text-[#4B5563]">
                ২এফএ সক্রিয় • Mandatory 2FA
              </p>
              <p className="font-ui text-2xl font-bold text-[#1F2937]">
                {toBanglaDigits(metrics.twoFaPercent)}%
              </p>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-[#6B7280]">
            সকল ব্যবহারকারী ওটিপি সুরক্ষিত
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF4EF] text-[#0B4631]">
              <Link2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-semibold text-[#4B5563]">
                সক্রিয় শিক্ষার্থী লিংক • Linked Students
              </p>
              <p className="font-ui text-2xl font-bold text-[#1F2937]">
                {toBanglaDigits(metrics.linkedStudentCount)}
              </p>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-[#6B7280]">
            অভিভাবক-শিক্ষার্থী যাচাইকৃত ম্যাপিং
          </p>
        </div>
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

      {/* 62/38 Split Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Accounts Directory (7/12) */}
        <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-sm lg:col-span-7">
          <div className="mb-4 flex items-center gap-2">
            <Users className="h-4 w-4 text-[#0B4631]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[#1F2937]">
              সকল অ্যাকাউন্ট তালিকা • Accounts Directory
            </h2>
          </div>

          {/* Role Filter Pills */}
          <div className="mb-3 flex flex-wrap gap-2">
            {(
              [
                { key: "ALL", label: "সকল (All)" },
                { key: "ADMIN", label: "অ্যাডমিন (Admin)" },
                { key: "MUFTI", label: "মুফতি (Mufti)" },
                { key: "USTAD", label: "উস্তাদ (Ustad)" },
                { key: "GUARDIAN", label: "অভিভাবক (Guardian)" },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#0B4631] text-white"
                      : "border border-[#E5E7EB] bg-[#F8F7F2] text-[#4B5563] hover:bg-[#EAF4EF]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search Bar */}
          <div className="relative mb-4">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="অনুসন্ধান করুন... (Search Name, Mobile or Staff ID)"
              className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 pl-9 pr-3 text-xs text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F8F7F2] text-[#4B5563]">
                  <th className="px-3 py-2.5 font-semibold">
                    নাম ও স্টাফ আইডি (Name & ID)
                  </th>
                  <th className="px-3 py-2.5 font-semibold">রোল (Role)</th>
                  <th className="px-3 py-2.5 font-semibold">মোবাইল (Mobile)</th>
                  <th className="px-3 py-2.5 font-semibold">২এফএ</th>
                  <th className="px-3 py-2.5 font-semibold">স্ট্যাটাস</th>
                  <th className="px-3 py-2.5 font-semibold">লিংক (Link)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6]">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-3 py-8 text-center text-xs text-[#6B7280]"
                    >
                      ফিল্টার অনুযায়ী কোনো অ্যাকাউন্ট পাওয়া যায়নি।
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const isSelf = u.id === currentAdminId;
                    return (
                      <tr key={u.id} className="hover:bg-[#F8F7F2]/60">
                        <td className="px-3 py-3">
                          <p className="font-semibold text-[#1F2937]">
                            {u.nameBn}
                          </p>
                          <p className="font-ui text-[10px] text-[#6B7280]">
                            ID: {u.staffId || "GUARDIAN"}
                            {isSelf ? " • আপনি (Current)" : ""}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <span className="inline-flex rounded-full bg-[#EAF4EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B4631]">
                            {u.roleLabelBn}
                          </span>
                        </td>
                        <td className="px-3 py-3 font-ui text-[#4B5563]">
                          {u.maskedPhone}
                        </td>
                        <td className="px-3 py-3 font-ui text-[11px] font-semibold text-[#0B4631]">
                          {u.is2faEnabled ? "✓ Active" : "Off"}
                        </td>
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            disabled={isSelf || togglingId === u.id}
                            title={
                              isSelf
                                ? "নিজের অ্যাকাউন্ট নিষ্ক্রিয় করা অনুমোদিত নয়"
                                : u.isActive
                                ? "অ্যাকাউন্ট নিষ্ক্রিয় করুন"
                                : "অ্যাকাউন্ট সক্রিয় করুন"
                            }
                            onClick={() => handleToggleActive(u)}
                            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38] disabled:cursor-not-allowed disabled:opacity-50 ${
                              u.isActive ? "bg-[#0B4631]" : "bg-[#D1D5DB]"
                            }`}
                            aria-label={`${u.nameBn} স্ট্যাটাস পরিবর্তন`}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                u.isActive ? "translate-x-6" : "translate-x-1"
                              }`}
                            />
                          </button>
                        </td>
                        <td className="px-3 py-3">
                          {u.linkedStudents.length > 0 ? (
                            <span className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F7F2] px-2.5 py-0.5 font-ui text-[10px] font-medium text-[#1F2937]">
                              {u.linkedStudents.map((s) => s.rollNumber).join(", ")}
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full border border-[#E5E7EB] bg-white px-2.5 py-0.5 text-[10px] text-[#6B7280]">
                              {u.role === "MUHTAMIM" || u.role === "NAZIM_E_TALIMAT"
                                ? "সর্বোচ্চ অ্যাক্সেস"
                                : u.role === "CHIEF_MUFTI" || u.role === "MUFTI_SANI"
                                ? "দারুল ইফতা"
                                : u.role === "ACCOUNTANT"
                                ? "অর্থ বিভাগ"
                                : "হিফজ বিভাগ"}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right: Provision New Account Form (5/12) */}
        <section className="rounded-xl border border-[#E5E7EB] border-t-4 border-t-[#C59B38] bg-white p-5 shadow-sm lg:col-span-5">
          <div className="mb-4 flex items-center gap-2 border-b border-[#E5E7EB] pb-3">
            <UserPlus className="h-4 w-4 text-[#0B4631]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[#1F2937]">
              নতুন অ্যাকাউন্ট তৈরি করুন • Provision New Account
            </h2>
          </div>

          <form onSubmit={handleCreateAccount} className="space-y-3.5">
            <div>
              <label
                htmlFor="provision-role"
                className="mb-1 block text-xs font-semibold text-[#1F2937]"
              >
                রোল নির্বাচন করুন / Select Role <span className="text-red-600">*</span>
              </label>
              <select
                id="provision-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 px-3 text-xs font-medium text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none"
              >
                {SCHEMA_ROLES.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="provision-name"
                className="mb-1 block text-xs font-semibold text-[#1F2937]"
              >
                পূর্ণ নাম / Full Name <span className="text-red-600">*</span>
              </label>
              <input
                ref={nameInputRef}
                id="provision-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="যেমন: মাওলানা জুবায়ের হাসান"
                className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 px-3 text-xs text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="provision-phone"
                className="mb-1 block text-xs font-semibold text-[#1F2937]"
              >
                মোবাইল নম্বর / Mobile Number <span className="text-red-600">*</span>
              </label>
              <input
                id="provision-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+880 1712-345678"
                className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 px-3 font-ui text-xs text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="provision-staff-id"
                  className="mb-1 block text-xs font-semibold text-[#1F2937]"
                >
                  স্টাফ আইডি (ঐচ্ছিক)
                </label>
                <input
                  id="provision-staff-id"
                  type="text"
                  value={staffId}
                  onChange={(e) => setStaffId(e.target.value)}
                  placeholder="যেমন: JM-ST-114"
                  className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 px-3 font-ui text-xs text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="provision-email"
                  className="mb-1 block text-xs font-semibold text-[#1F2937]"
                >
                  ইমেইল (ঐচ্ছিক)
                </label>
                <input
                  id="provision-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ustad@jamiamadrasa.edu.bd"
                  className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 px-3 font-ui text-xs text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="provision-password"
                className="mb-1 block text-xs font-semibold text-[#1F2937]"
              >
                প্রাথমিক পাসওয়ার্ড / Temporary Password{" "}
                <span className="text-red-600">*</span>
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <KeyRound
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]"
                    aria-hidden="true"
                  />
                  <input
                    id="provision-password"
                    type="text"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="কমপক্ষে ৮ অক্ষর"
                    className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 pl-8 pr-3 font-ui text-xs text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setPassword(generateStrongTemporaryPassword())}
                  className="min-h-[44px] shrink-0 rounded-lg bg-[#C59B38] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#B0882C]"
                >
                  Generate
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="provision-student"
                className="mb-1 block text-xs font-semibold text-[#1F2937]"
              >
                সংযুক্ত শিক্ষার্থী / Linked Student (অভিভাবকের জন্য ঐচ্ছিক)
              </label>
              <select
                id="provision-student"
                value={linkedStudentId}
                onChange={(e) => setLinkedStudentId(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 px-3 text-xs text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none"
              >
                <option value="">-- কোনো শিক্ষার্থী সংযুক্ত নয় --</option>
                {studentOptions.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.rollNumber} ({st.nameBn} • {st.departmentNameBn})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={isCreating}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B4631] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#073323] disabled:opacity-60"
            >
              {isCreating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>অ্যাকাউন্ট তৈরি হচ্ছে...</span>
                </>
              ) : (
                <span>অ্যাকাউন্ট তৈরি ও SMS পাঠান → (Create Account & Send SMS)</span>
              )}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
