import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Clock, FileCheck, Inbox } from "lucide-react";
import prisma from "@/lib/prisma";
import { requirePortalRole } from "@/lib/auth/rbac";
import { PortalShell } from "@/components/portal/PortalShell";
import { toBanglaDigits } from "@/lib/hijri";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "দারুল ইফতা ওয়ার্কবেঞ্চ | Mufti Portal — জামিয়া মাদ্রাসা",
  },
  robots: { index: false, follow: false },
};

export default async function MuftiPortalPage() {
  const user = await requirePortalRole("/portal/mufti");

  const counts = await prisma.fatwa
    .groupBy({
      by: ["status"],
      _count: { _all: true },
    })
    .catch(() => []);

  const countByStatus = new Map(
    counts.map((c) => [c.status, c._count._all ?? 0])
  );

  const cards = [
    {
      labelBn: "নতুন প্রশ্ন (Incoming)",
      count: countByStatus.get("INCOMING_QUESTION") ?? 0,
      icon: Inbox,
      tone: "bg-[#FDF8E8] text-[#8A691B]",
    },
    {
      labelBn: "মুফতি সানী খসড়া (Drafted)",
      count: countByStatus.get("DRAFTED_BY_MUFTI_SANI") ?? 0,
      icon: Clock,
      tone: "bg-[#EAF4EF] text-[#0B4631]",
    },
    {
      labelBn: "সংশোধনের পর্যায়ে (Revision)",
      count: countByStatus.get("REVISION_REQUESTED") ?? 0,
      icon: FileCheck,
      tone: "bg-[#FDF8E8] text-[#8A691B]",
    },
    {
      labelBn: "প্রকাশিত ও সিলমোহরকৃত (Published)",
      count: countByStatus.get("PUBLISHED_WITH_SEAL") ?? 0,
      icon: CheckCircle2,
      tone: "bg-[#EAF4EF] text-[#0B4631]",
    },
  ];

  return (
    <PortalShell
      user={user}
      titleEn="Darul Ifta Maker-Checker Workbench"
      subtitleBn="মুফতি পোর্টাল — ইফতা গবেষণা, খসড়া ও প্রধান মুফতির অনুমোদন ওয়ার্কবেঞ্চ"
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.labelBn}
                className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
              >
                <span
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${card.tone}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-3 text-xs font-semibold text-[#4B5563]">
                  {card.labelBn}
                </p>
                <p className="mt-1 text-2xl font-bold text-[#1F2937]">
                  {toBanglaDigits(card.count)} টি
                </p>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#C59B38]/40 bg-white p-6 shadow-sm">
          <div>
            <h2 className="text-base font-bold text-[#0B4631]">
              মেকার-চেকার ফতোয়া ওয়ার্কবেঞ্চ (Phase 10 Ready)
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#4B5563]">
              বর্তমানে {user.roleLabelBn} হিসেবে সক্রিয় সেশন যাচাইকৃত। প্রকাশিত ফতোয়া আর্কাইভ নিচে থেকে দেখুন।
            </p>
          </div>
          <Link
            href="/darul-ifta"
            className="inline-flex min-h-[44px] items-center rounded-lg bg-[#0B4631] px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#073323]"
          >
            প্রকাশিত দারুল ইফতা আর্কাইভ →
          </Link>
        </div>
      </div>
    </PortalShell>
  );
}
