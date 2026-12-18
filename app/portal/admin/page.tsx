import type { Metadata } from "next";
import { ShieldCheck, Users, Wallet, ClipboardList } from "lucide-react";
import prisma from "@/lib/prisma";
import { requirePortalRole } from "@/lib/auth/rbac";
import { PortalShell } from "@/components/portal/PortalShell";
import { toBanglaDigits } from "@/lib/hijri";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "প্রশাসনিক কমান্ড সেন্টার | Admin Portal — জামিয়া মাদ্রাসা",
  },
  robots: { index: false, follow: false },
};

export default async function AdminPortalPage() {
  const user = await requirePortalRole("/portal/admin");

  const [admissionsCount, verifiedDonationsAgg, studentsCount, recentAudits] =
    await Promise.all([
      prisma.admissionApplication.count().catch(() => 0),
      prisma.donation
        .aggregate({
          where: { status: "AUTO_VERIFIED" },
          _count: { _all: true },
          _sum: { amountBdt: true },
        })
        .catch(() => ({ _count: { _all: 0 }, _sum: { amountBdt: 0 } })),
      prisma.student.count({ where: { isActive: true } }).catch(() => 0),
      prisma.auditLog
        .findMany({
          orderBy: { createdAt: "desc" },
          take: 5,
          select: {
            id: true,
            action: true,
            actorRole: true,
            targetType: true,
            createdAt: true,
          },
        })
        .catch(() => []),
    ]);

  return (
    <PortalShell
      user={user}
      titleEn="Enterprise Administration Command Center"
      subtitleBn="প্রশাসনিক ড্যাশবোর্ড — ভর্তি, শিক্ষার্থী, শরয়ি হিসাব ও অডিট লগ"
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
            <Users className="h-5 w-5 text-[#0B4631]" aria-hidden="true" />
            <p className="mt-2 text-xs text-[#4B5563]">সক্রিয় শিক্ষার্থী</p>
            <p className="mt-1 text-2xl font-bold text-[#0B4631]">
              {toBanglaDigits(studentsCount)} জন
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
            <ClipboardList className="h-5 w-5 text-[#C59B38]" aria-hidden="true" />
            <p className="mt-2 text-xs text-[#4B5563]">অনলাইন ভর্তি আবেদন</p>
            <p className="mt-1 text-2xl font-bold text-[#1F2937]">
              {toBanglaDigits(admissionsCount)} টি
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
            <Wallet className="h-5 w-5 text-[#0B4631]" aria-hidden="true" />
            <p className="mt-2 text-xs text-[#4B5563]">যাচাইকৃত অনুদান</p>
            <p className="mt-1 text-2xl font-bold text-[#0B4631]">
              ৳ {toBanglaDigits(verifiedDonationsAgg._sum.amountBdt ?? 0)}
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
            <ShieldCheck className="h-5 w-5 text-[#C59B38]" aria-hidden="true" />
            <p className="mt-2 text-xs text-[#4B5563]">রসিদ সংখ্যা</p>
            <p className="mt-1 text-2xl font-bold text-[#1F2937]">
              {toBanglaDigits(verifiedDonationsAgg._count._all ?? 0)} টি
            </p>
          </div>
        </div>

        <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-[#1F2937]">
            সাম্প্রতিক নিরাপত্তা অডিট লগ (Recent Immutable Audit Trail)
          </h2>
          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E5E7EB]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#EAF4EF] text-[#0B4631]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Action</th>
                  <th className="px-4 py-2.5 font-semibold">Actor Role</th>
                  <th className="px-4 py-2.5 font-semibold">Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {recentAudits.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-2.5 font-ui font-semibold text-[#1F2937]">
                      {row.action}
                    </td>
                    <td className="px-4 py-2.5 font-ui text-[#4B5563]">
                      {row.actorRole}
                    </td>
                    <td className="px-4 py-2.5 font-ui text-[#0B4631]">
                      {row.targetType}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </PortalShell>
  );
}
