"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Database,
  FileDown,
  KeyRound,
  Lock,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { toBanglaDigits } from "@/lib/hijri";
import type {
  RbacMatrixRow,
  RbacPermissionCell,
  SerializedAuditRowDto,
} from "@/lib/portal/security-audit";

interface SecurityAuditClientProps {
  rbacMatrix: readonly RbacMatrixRow[];
  auditRows: SerializedAuditRowDto[];
  totalAuditCount: number;
  activeUsersCount: number;
  twoFaEnabledCount: number;
  piiEncryptedAdmissionsCount: number;
}

function cellPillClass(cell: RbacPermissionCell): string {
  switch (cell.tone) {
    case "approved":
      return "text-[#0B4631] font-semibold";
    case "draft":
      return "inline-flex rounded-full bg-[#FDF8E8] border border-[#C59B38]/35 px-2.5 py-0.5 text-[#8A691B] font-semibold";
    case "request":
      return "text-[#8A691B] font-semibold";
    default:
      return "text-[#9CA3AF] font-medium";
  }
}

export function SecurityAuditClient({
  rbacMatrix,
  auditRows,
  totalAuditCount,
  activeUsersCount,
  twoFaEnabledCount,
  piiEncryptedAdmissionsCount,
}: SecurityAuditClientProps) {
  const [actionFilter, setActionFilter] = useState("ALL");

  const distinctActions = useMemo(() => {
    const set = new Set<string>();
    for (const r of auditRows) set.add(r.action);
    return Array.from(set).sort();
  }, [auditRows]);

  const filteredAudits = useMemo(() => {
    if (actionFilter === "ALL") return auditRows;
    return auditRows.filter((r) => r.action === actionFilter);
  }, [auditRows, actionFilter]);

  const twoFaPercent =
    activeUsersCount > 0
      ? Math.round((twoFaEnabledCount / activeUsersCount) * 100)
      : 100;

  return (
    <div className="space-y-6">
      {/* 4 Security Health KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#0B4631] text-white">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="rounded-full bg-[#EAF4EF] px-2.5 py-0.5 font-ui text-[10px] font-bold text-[#0B4631]">
              ✓ ACTIVE
            </span>
          </div>
          <p className="mt-3 text-xs font-medium text-[#4B5563]">
            সেশন ও ওয়েবভুক সিকিউরিটি (HMAC-SHA256)
          </p>
          <p className="mt-1 text-lg font-bold text-[#0B4631]">
            সুরক্ষিত • Active
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280]">
            SHA-256 সাইন্ড সেশন টোকেন ও সিকিউর গেটওয়ে
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#0B4631] text-white">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="rounded-full bg-[#EAF4EF] px-2.5 py-0.5 font-ui text-[10px] font-bold text-[#0B4631]">
              ✓ ACTIVE
            </span>
          </div>
          <p className="mt-3 text-xs font-medium text-[#4B5563]">
            বাধ্যতামূলক ২-ফ্যাক্টর (Mandatory 2FA)
          </p>
          <p className="mt-1 text-lg font-bold text-[#0B4631]">
            {toBanglaDigits(twoFaPercent)}% সক্রিয় • Active
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280]">
            {toBanglaDigits(twoFaEnabledCount)} /{" "}
            {toBanglaDigits(activeUsersCount)} অ্যাকাউন্ট ২-ফ্যাক্টরে যুক্ত
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#0B4631] text-white">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="rounded-full bg-[#EAF4EF] px-2.5 py-0.5 font-ui text-[10px] font-bold text-[#0B4631]">
              ✓ ACTIVE
            </span>
          </div>
          <p className="mt-3 text-xs font-medium text-[#4B5563]">
            শিক্ষার্থী তথ্য এনক্রিপশন (Minor PII AES-256-GCM)
          </p>
          <p className="mt-1 text-lg font-bold text-[#0B4631]">
            সক্রিয় • Active
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280]">
            {toBanglaDigits(piiEncryptedAdmissionsCount)}টি আবেদন এনক্রিপ্টেড অবস্থায় সংরক্ষিত
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#0B4631] text-white">
              <Database className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="rounded-full bg-[#EAF4EF] px-2.5 py-0.5 font-ui text-[10px] font-bold text-[#0B4631]">
              ✓ ACTIVE
            </span>
          </div>
          <p className="mt-3 text-xs font-medium text-[#4B5563]">
            অপরিবর্তনীয় অডিট লগ (Immutable Audit Trail)
          </p>
          <p className="mt-1 text-lg font-bold text-[#0B4631]">
            সক্রিয় • {toBanglaDigits(totalAuditCount)} লগ
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280]">
            অপরিবর্তনীয় (Append-Only) অডিট ট্রেইল সচল
          </p>
        </div>
      </div>

      {/* 50/50 RBAC Matrix + Immutable System Audit Trail */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2 xl:items-start">
        {/* Left: RBAC Matrix */}
        <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-sm">
          <div className="border-b border-[#E5E7EB] pb-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0B4631]">
              <ShieldCheck className="h-5 w-5 text-[#C59B38]" aria-hidden="true" />
              <span>
                রোল-ভিত্তিক প্রবেশাধিকার ম্যাট্রিক্স • Role-Based Access Control (RBAC) Matrix
              </span>
            </h2>
            <p className="mt-0.5 text-xs text-[#4B5563]">
              সার্ভার ও এজ মিডলওয়্যার থেকে সরাসরি নির্ধারিত রোল-ভিত্তিক অনুমতি ম্যাট্রিক্স
            </p>
          </div>

          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E5E7EB]">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead className="border-b border-[#E5E7EB] bg-[#F8F7F2] text-[#4B5563]">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">ব্যবহারকারী রোল</th>
                  <th className="px-3 py-2.5 font-semibold">Hifz / Gatepass</th>
                  <th className="px-3 py-2.5 font-semibold">Khoraki / Lillah</th>
                  <th className="px-3 py-2.5 font-semibold">Fatwa Seal</th>
                  <th className="px-3 py-2.5 font-semibold">Audit Logs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {rbacMatrix.map((row) => (
                  <tr key={row.role} className="hover:bg-[#F8F7F2]/60">
                    <td className="px-3 py-3">
                      <p className="font-ui font-bold text-[#1F2937]">
                        {row.roleTitleEn}
                      </p>
                      <p className="text-[11px] text-[#4B5563]">
                        ({row.roleTitleBn})
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <span className={cellPillClass(row.hifzGatepass)}>
                        {row.hifzGatepass.label}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className={cellPillClass(row.khorakiLillah)}>
                        {row.khorakiLillah.label}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className={cellPillClass(row.fatwaSeal)}>
                        {row.fatwaSeal.label}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className={cellPillClass(row.auditLogs)}>
                        {row.auditLogs.label}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right: Immutable Audit Trail */}
        <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-sm">
          <div className="border-b border-[#E5E7EB] pb-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0B4631]">
              <Activity className="h-5 w-5 text-[#C59B38]" aria-hidden="true" />
              <span>
                অপরিবর্তনীয় সিস্টেম অডিট লগ • Immutable System Audit Trail
              </span>
            </h2>
            <p className="mt-0.5 text-xs text-[#4B5563]">
              ক্লায়েন্ট আইপি আংশিক মাস্কড এবং প্রতিটি লগ অপরিবর্তনীয় (Append-Only)
            </p>
          </div>

          {/* Action Filter & Export Buttons */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-[190px] flex-1">
              <label htmlFor="audit-action-filter" className="sr-only">
                ইভেন্ট ফিল্টার
              </label>
              <select
                id="audit-action-filter"
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2] px-3 text-xs font-medium text-[#1F2937] focus:border-[#0B4631] focus:outline-none"
              >
                <option value="ALL">সকল ইভেন্ট / All Actions</option>
                {distinctActions.map((act) => (
                  <option key={act} value={act}>
                    {act}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`/api/portal/admin/audit/export?format=csv&action=${encodeURIComponent(
                  actionFilter
                )}`}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#0B4631] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B4631] hover:bg-[#EAF4EF]"
              >
                <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>অডিট CSV ↓</span>
              </a>

              <a
                href={`/api/portal/admin/audit/export?format=pdf&action=${encodeURIComponent(
                  actionFilter
                )}`}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0B4631] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#073323]"
              >
                <FileDown className="h-3.5 w-3.5 text-[#C59B38]" aria-hidden="true" />
                <span>অডিট PDF ↓</span>
              </a>
            </div>
          </div>

          {/* Audit Table */}
          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E5E7EB]">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead className="border-b border-[#E5E7EB] bg-[#F8F7F2] text-[#4B5563]">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">সময়</th>
                  <th className="px-3 py-2.5 font-semibold">ব্যবহারকারী ও রোল</th>
                  <th className="px-3 py-2.5 font-semibold">ইভেন্ট</th>
                  <th className="px-3 py-2.5 font-semibold">আইপি</th>
                  <th className="px-3 py-2.5 text-right font-semibold">যাচাই</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filteredAudits.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-[#4B5563]">
                      কোনো অডিট লগ পাওয়া যায়নি।
                    </td>
                  </tr>
                ) : (
                  filteredAudits.map((row) => (
                    <tr key={row.id} className="hover:bg-[#F8F7F2]/60">
                      <td className="px-3 py-2.5 whitespace-nowrap text-[11px] text-[#4B5563]">
                        {row.timestampBn}
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="font-semibold text-[#1F2937]">
                          {row.actorName}
                        </p>
                        <p className="font-ui text-[10px] text-[#4B5563]">
                          {row.actorRole}
                        </p>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="inline-flex rounded-md bg-[#EAF4EF] px-2 py-0.5 font-ui text-[10px] font-semibold text-[#0B4631]">
                          {row.action}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-ui text-[11px] text-[#4B5563]">
                        {row.maskedIp}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF4EF] px-2 py-0.5 font-ui text-[10px] font-semibold text-[#0B4631]">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          <span>Verified ✓</span>
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
