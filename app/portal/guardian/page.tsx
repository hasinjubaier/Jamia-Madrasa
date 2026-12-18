import type { Metadata } from "next";
import Link from "next/link";
import { Award, BookOpen, CalendarDays, DoorOpen, Wallet } from "lucide-react";
import prisma from "@/lib/prisma";
import { requirePortalRole } from "@/lib/auth/rbac";
import { PortalShell } from "@/components/portal/PortalShell";
import { toBanglaDigits } from "@/lib/hijri";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "অভিভাবক ড্যাশবোর্ড | Guardian Portal — জামিয়া মাদ্রাসা",
  },
  robots: { index: false, follow: false },
};

export default async function GuardianPortalPage() {
  const user = await requirePortalRole("/portal/guardian");

  const students = await prisma.student
    .findMany({
      where: { guardianId: user.id, isActive: true },
      select: {
        id: true,
        rollNumber: true,
        nameBn: true,
        nameEn: true,
        isLillahOrphan: true,
        department: { select: { nameBn: true } },
        _count: {
          select: {
            hifzLogs: true,
            khorakiPayments: true,
            gatepassRequests: true,
          },
        },
      },
    })
    .catch(() => []);

  return (
    <PortalShell
      user={user}
      titleEn="Guardian Dashboard & Student Overview"
      subtitleBn="অভিভাবক ড্যাশবোর্ড — শিক্ষার্থীর হিফজ, খোরাকি ও গেটপাস তথ্য"
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
            <BookOpen className="h-5 w-5 text-[#0B4631]" aria-hidden="true" />
            <p className="mt-2 text-xs text-[#4B5563]">সংযুক্ত শিক্ষার্থী</p>
            <p className="mt-1 text-2xl font-bold text-[#0B4631]">
              {toBanglaDigits(students.length)} জন
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
            <CalendarDays className="h-5 w-5 text-[#C59B38]" aria-hidden="true" />
            <p className="mt-2 text-xs text-[#4B5563]">হিফজ সবক লগ</p>
            <p className="mt-1 text-2xl font-bold text-[#1F2937]">
              {toBanglaDigits(
                students.reduce((sum, s) => sum + s._count.hifzLogs, 0)
              )}
              টি
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
            <Wallet className="h-5 w-5 text-[#0B4631]" aria-hidden="true" />
            <p className="mt-2 text-xs text-[#4B5563]">খোরাকি রেকর্ড</p>
            <p className="mt-1 text-2xl font-bold text-[#1F2937]">
              {toBanglaDigits(
                students.reduce((sum, s) => sum + s._count.khorakiPayments, 0)
              )}
              টি
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
            <DoorOpen className="h-5 w-5 text-[#C59B38]" aria-hidden="true" />
            <p className="mt-2 text-xs text-[#4B5563]">গেটপাস অনুরোধ</p>
            <p className="mt-1 text-2xl font-bold text-[#1F2937]">
              {toBanglaDigits(
                students.reduce((sum, s) => sum + s._count.gatepassRequests, 0)
              )}
              টি
            </p>
          </div>
        </div>

        <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-[#1F2937]">
            আপনার অধীনস্থ শিক্ষার্থী তালিকা (Linked Students)
          </h2>
          {students.length === 0 ? (
            <p className="mt-3 text-sm text-[#4B5563]">
              এই মুহূর্তে আপনার অ্যাকাউন্টের সাথে কোনো সক্রিয় শিক্ষার্থী যুক্ত নেই।
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              {students.map((st) => (
                <div
                  key={st.id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-[#E5E7EB] bg-[#F8F7F2] p-4"
                >
                  <div>
                    <p className="text-sm font-bold text-[#0B4631]">
                      {st.nameBn}{" "}
                      <span className="font-ui text-xs text-[#4B5563]">
                        ({st.rollNumber})
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-[#4B5563]">
                      {st.department.nameBn}
                    </p>
                    {st.isLillahOrphan && (
                      <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#FDF8E8] px-2.5 py-0.5 text-[11px] font-bold text-[#8A691B]">
                        <Award className="h-3 w-3" aria-hidden="true" />
                        <span>লিল্লাহ ফ্রি বোর্ডিং</span>
                      </span>
                    )}
                  </div>
                  <Link
                    href={`/results?roll=${encodeURIComponent(st.rollNumber)}`}
                    className="inline-flex min-h-[44px] shrink-0 items-center rounded-lg bg-[#0B4631] px-4 py-2 text-xs font-semibold text-white hover:bg-[#073323]"
                  >
                    ফলাফল ও সবক দেখুন →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </PortalShell>
  );
}
