import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, ClipboardCheck, DoorOpen } from "lucide-react";
import prisma from "@/lib/prisma";
import { requirePortalRole } from "@/lib/auth/rbac";
import { PortalShell } from "@/components/portal/PortalShell";
import { toBanglaDigits } from "@/lib/hijri";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "উস্তাদ ড্যাশবোর্ড | Ustad Portal — জামিয়া মাদ্রাসা",
  },
  robots: { index: false, follow: false },
};

export default async function UstadPortalPage() {
  const user = await requirePortalRole("/portal/ustad");

  const [hifzStudentsCount, loggedCount] = await Promise.all([
    prisma.student
      .count({
        where: { isActive: true, department: { slug: "hifzul-quran" } },
      })
      .catch(() => 0),
    prisma.hifzSabaqLog
      .count({ where: { ustadId: user.id } })
      .catch(() => 0),
  ]);

  return (
    <PortalShell
      user={user}
      titleEn="Hifz Ustad & Classroom Dashboard"
      subtitleBn="উস্তাদ পোর্টাল — দৈনিক হিফজ সবক এন্ট্রি ও উপস্থিতি ব্যবস্থাপনা"
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="rounded-xl border border-[#E5E7EB] border-t-4 border-t-[#0B4631] bg-white p-6 shadow-sm">
          <BookOpen className="h-6 w-6 text-[#0B4631]" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-[#1F2937]">
            দৈনিক হিফজ সবক ও আমুখতা লগ
          </h2>
          <p className="mt-1 text-xs text-[#4B5563]">
            মোট সক্রিয় হিফজ ছাত্র: {toBanglaDigits(hifzStudentsCount)} জন • রেকর্ডকৃত লগ:{" "}
            {toBanglaDigits(loggedCount)}টি
          </p>
          <span className="mt-4 inline-flex rounded-full bg-[#EAF4EF] px-3 py-1 text-xs font-bold text-[#0B4631]">
            Phase 9 এ পূর্ণাঙ্গ সবক এন্ট্রি মডিউল যুক্ত হবে
          </span>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] border-t-4 border-t-[#C59B38] bg-white p-6 shadow-sm">
          <ClipboardCheck className="h-6 w-6 text-[#8A691B]" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-[#1F2937]">
            বোর্ডিং ও ক্লাস উপস্থিতি
          </h2>
          <p className="mt-1 text-xs text-[#4B5563]">
            প্রতিদিনের ফজর-পরবর্তী সবক ও মাগরিব-পরবর্তী আমুখতা হাজিরা।
          </p>
          <Link
            href="/results"
            className="mt-4 inline-flex min-h-[44px] items-center rounded-lg border border-[#0B4631] px-4 py-2 text-xs font-semibold text-[#0B4631] hover:bg-[#EAF4EF]"
          >
            অভিভাবক ফলাফল পোর্টাল দেখুন →
          </Link>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] border-t-4 border-t-[#0B4631] bg-white p-6 shadow-sm">
          <DoorOpen className="h-6 w-6 text-[#0B4631]" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-[#1F2937]">
            আবাসিক গেটপাস সুপারিশ (Maker)
          </h2>
          <p className="mt-1 text-xs text-[#4B5563]">
            শিক্ষার্থীর ছুটির আবেদন যাচাই করে নাযেমে তালীমাতের নিকট প্রেরণ।
          </p>
        </div>
      </div>
    </PortalShell>
  );
}
