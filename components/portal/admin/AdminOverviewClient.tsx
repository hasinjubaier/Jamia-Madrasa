import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ClipboardCheck,
  FileCheck2,
  Scale,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { toBanglaDigits } from "@/lib/hijri";

export interface AdminOverviewStats {
  activeStudentsCount: number;
  pendingAdmissionsCount: number;
  verifiedLillahZakatBdt: number;
  pendingFatwasCount: number;
  activeUsersCount: number;
}

export interface AdminOverviewLogItem {
  id: string;
  actorRole: string;
  action: string;
  targetType: string;
  createdAtLabel: string;
}

interface AdminOverviewClientProps {
  canManageUsersAndAdmissions: boolean;
  stats: AdminOverviewStats;
  recentLogs: AdminOverviewLogItem[];
}

export function AdminOverviewClient({
  canManageUsersAndAdmissions,
  stats,
  recentLogs,
}: AdminOverviewClientProps) {
  return (
    <div className="space-y-6">
      {/* Executive KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF4EF] text-[#0B4631]">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-semibold text-[#4B5563]">
                সক্রিয় শিক্ষার্থী • Students
              </p>
              <p className="font-ui text-2xl font-bold text-[#1F2937]">
                {toBanglaDigits(stats.activeStudentsCount)}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FDF8E8] text-[#C59B38]">
              <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-semibold text-[#4B5563]">
                অপেক্ষমাণ ভর্তি • Pending Exams
              </p>
              <p className="font-ui text-2xl font-bold text-[#1F2937]">
                {toBanglaDigits(stats.pendingAdmissionsCount)}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF4EF] text-[#0B4631]">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-semibold text-[#4B5563]">
                ভেরিফায়েড অনুদান • Donations
              </p>
              <p className="font-ui text-xl font-bold text-[#1F2937]">
                ৳ {stats.verifiedLillahZakatBdt.toLocaleString("en-US")}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FDF8E8] text-[#8A691B]">
              <Scale className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-semibold text-[#4B5563]">
                চলমান ফতোয়া • Pending Fatwas
              </p>
              <p className="font-ui text-2xl font-bold text-[#1F2937]">
                {toBanglaDigits(stats.pendingFatwasCount)}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF4EF] text-[#0B4631]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-semibold text-[#4B5563]">
                সক্রিয় পোর্টাল অ্যাকাউন্ট • Users
              </p>
              <p className="font-ui text-2xl font-bold text-[#1F2937]">
                {toBanglaDigits(stats.activeUsersCount)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Role-Aware Command Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {canManageUsersAndAdmissions && (
          <Link
            href="/portal/admin/users"
            className="group flex flex-col justify-between rounded-xl border border-[#E5E7EB] border-t-4 border-t-[#0B4631] bg-white p-5 shadow-sm transition-all hover:border-[#0B4631] hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF4EF] text-[#0B4631]">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-[#EAF4EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B4631]">
                  RBAC Provisioning
                </span>
              </div>
              <h2 className="mt-4 text-base font-bold text-[#1F2937]">
                ব্যবহারকারী, স্টাফ ও অভিভাবক অ্যাকাউন্ট ব্যবস্থাপনা
              </h2>
              <p className="mt-1 text-xs text-[#4B5563]">
                নতুন উস্তাদ, মুফতি, হিসাবরক্ষক বা অভিভাবক অ্যাকাউন্ট তৈরি, রোল
                নির্ধারণ ও অ্যাক্সেস নিয়ন্ত্রণ করুন।
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B4631] group-hover:underline">
              <span>User Directory খুলুন</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        )}

        {canManageUsersAndAdmissions && (
          <Link
            href="/portal/admin/admissions"
            className="group flex flex-col justify-between rounded-xl border border-[#E5E7EB] border-t-4 border-t-[#C59B38] bg-white p-5 shadow-sm transition-all hover:border-[#C59B38] hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#FDF8E8] text-[#8A691B]">
                  <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-[#FDF8E8] px-2.5 py-0.5 text-[11px] font-semibold text-[#8A691B]">
                  {toBanglaDigits(stats.pendingAdmissionsCount)} অপেক্ষমাণ
                </span>
              </div>
              <h2 className="mt-4 text-base font-bold text-[#1F2937]">
                অনলাইন ভর্তি অনুমোদন ও নোটিশ/লাইব্রেরি CMS
              </h2>
              <p className="mt-1 text-xs text-[#4B5563]">
                এক ক্লিকে শিক্ষার্থী ভর্তি অনুমোদন (রোল ও অভিভাবক অ্যাকাউন্ট
                অটো-তৈরি) এবং নোটিশ বোর্ড ও ডিজিটাল কুতুবখানা প্রকাশ করুন।
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B4631] group-hover:underline">
              <span>Admissions & CMS খুলুন</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        )}

        <Link
          href="/portal/admin/accounts"
          className="group flex flex-col justify-between rounded-xl border border-[#E5E7EB] border-t-4 border-t-[#0B4631] bg-white p-5 shadow-sm transition-all hover:border-[#0B4631] hover:shadow-md"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF4EF] text-[#0B4631]">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="rounded-full bg-[#EAF4EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B4631]">
                Shariah Ledger
              </span>
            </div>
            <h2 className="mt-4 text-base font-bold text-[#1F2937]">
              খোরাকি, লিল্লাহ ও যাকাত হিসাব লেজার (Shariah Accounts)
            </h2>
            <p className="mt-1 text-xs text-[#4B5563]">
              শরয়ী তামলীক পৃথকীকরণ সহ অনুদান রিকনসিলিয়েশন, মাসিক ছাত্র খোরাকি
              সংগ্রহ ও অফিশিয়াল পিডিএফ রসিদ পরিচালনা করুন।
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B4631] group-hover:underline">
            <span>Financial Ledger খুলুন</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>

        {canManageUsersAndAdmissions && (
          <Link
            href="/portal/admin/security"
            className="group flex flex-col justify-between rounded-xl border border-[#E5E7EB] border-t-4 border-t-[#C59B38] bg-white p-5 shadow-sm transition-all hover:border-[#C59B38] hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#FDF8E8] text-[#8A691B]">
                  <FileCheck2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-[#EAF4EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B4631]">
                  2FA & AES-256
                </span>
              </div>
              <h2 className="mt-4 text-base font-bold text-[#1F2937]">
                সিস্টেম নিরাপত্তা, RBAC ম্যাট্রিক্স ও অডিট ট্রেইল
              </h2>
              <p className="mt-1 text-xs text-[#4B5563]">
                অপরিবর্তনীয় অডিট লগ পর্যবেক্ষণ, CSV/PDF এক্সপোর্ট এবং সিস্টেমব্যাপী
                রোল-ভিত্তিক অনুমোদন ম্যাট্রিক্স যাচাই করুন।
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B4631] group-hover:underline">
              <span>Security & Audit Logs খুলুন</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        )}
      </div>

      {/* Recent Immutable Audit Activity */}
      {canManageUsersAndAdmissions && (
        <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#E5E7EB] pb-3">
            <div>
              <h3 className="text-sm font-bold text-[#1F2937]">
                সাম্প্রতিক অপরিবর্তনীয় অডিট ট্রেইল • Recent Governance Activity
              </h3>
              <p className="text-xs text-[#4B5563]">
                সর্বশেষ গুরুত্বপূর্ণ অ্যাডমিন, অনুমোদন ও নিরাপত্তা কার্যক্রম
              </p>
            </div>
            <Link
              href="/portal/admin/security"
              className="text-xs font-semibold text-[#0B4631] hover:underline"
            >
              সম্পূর্ণ লগ দেখুন →
            </Link>
          </div>

          {recentLogs.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#6B7280]">
              এখনও কোনো সাম্প্রতিক অডিট রেকর্ড পাওয়া যায়নি।
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E7EB] text-[#4B5563]">
                    <th className="py-2 pr-4 font-semibold">সময় (Time)</th>
                    <th className="py-2 pr-4 font-semibold">ভূমিকা (Role)</th>
                    <th className="py-2 pr-4 font-semibold">অ্যাকশন (Action)</th>
                    <th className="py-2 font-semibold">টার্গেট (Target)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F4F6]">
                  {recentLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 pr-4 font-ui text-[#4B5563]">
                        {log.createdAtLabel}
                      </td>
                      <td className="py-2.5 pr-4 font-ui font-medium text-[#1F2937]">
                        {log.actorRole}
                      </td>
                      <td className="py-2.5 pr-4">
                        <span className="inline-flex rounded-full bg-[#EAF4EF] px-2.5 py-0.5 font-ui text-[11px] font-semibold text-[#0B4631]">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-2.5 font-ui text-[#4B5563]">
                        {log.targetType}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
