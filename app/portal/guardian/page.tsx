import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { getBilingualHijriDate } from "@/lib/hijri";
import { requirePortalRole } from "@/lib/auth/rbac";
import { serializeGuardianWorkspaceData } from "@/lib/portal/serializer";
import { PortalShell } from "@/components/portal/PortalShell";
import { GuardianWorkspaceClient } from "@/components/portal/guardian/GuardianWorkspaceClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "অভিভাবক পোর্টাল | Guardian Dashboard — জামিয়া মাদ্রাসা",
  },
  robots: { index: false, follow: false },
};

export default async function GuardianPortalPage() {
  const user = await requirePortalRole("/portal/guardian");
  const dateInfo = getBilingualHijriDate();

  const [dbGuardianRes, studentsRes] = await Promise.allSettled([
    prisma.user.findUnique({
      where: { id: user.id },
      select: { name: true, phone: true },
    }),
    prisma.student.findMany({
      where: { guardianId: user.id, isActive: true },
      orderBy: { rollNumber: "asc" },
      select: {
        id: true,
        rollNumber: true,
        nameBn: true,
        nameEn: true,
        section: true,
        residentialType: true,
        isLillahOrphan: true,
        monthlyKhoraki: true,
        department: {
          select: { id: true, slug: true, nameBn: true, nameEn: true },
        },
        hifzLogs: {
          orderBy: { logDate: "desc" },
          take: 10,
          select: {
            id: true,
            logDate: true,
            sabaqPara: true,
            sabaqPage: true,
            satSabaqGrade: true,
            amukhtaAmount: true,
            attendance: true,
            ustadRemark: true,
          },
        },
        gatepassRequests: {
          orderBy: { createdAt: "desc" },
          take: 15,
          select: {
            id: true,
            studentId: true,
            requestedByName: true,
            reason: true,
            leaveDays: true,
            status: true,
            createdAt: true,
          },
        },
        khorakiPayments: {
          orderBy: { createdAt: "desc" },
          take: 10,
          select: {
            id: true,
            receiptNo: true,
            billingMonth: true,
            amountBdt: true,
            channel: true,
            status: true,
            createdAt: true,
          },
        },
      },
    }),
  ]);

  const dbGuardian =
    dbGuardianRes.status === "fulfilled" ? dbGuardianRes.value : null;
  const students = studentsRes.status === "fulfilled" ? studentsRes.value : [];

  const smsLogs = dbGuardian?.phone
    ? await prisma.smsLog
        .findMany({
          where: {
            phone: dbGuardian.phone,
            category: {
              in: [
                "HIFZ_DAILY_REPORT",
                "KHORAKI_PAYMENT",
                "GATEPASS_APPROVED",
                "GATEPASS_REJECTED",
                "GATEPASS_REQUESTED",
              ],
            },
          },
          orderBy: { createdAt: "desc" },
          take: 15,
          select: {
            id: true,
            phone: true,
            category: true,
            message: true,
            status: true,
            createdAt: true,
          },
        })
        .catch(() => [])
    : [];

  const initialData = serializeGuardianWorkspaceData({
    guardianName: dbGuardian?.name ?? user.nameBn,
    guardianPhone: dbGuardian?.phone ?? "",
    students,
    smsLogs,
  });

  const pendingCount = initialData.students.reduce(
    (sum, s) =>
      sum + s.gatepasses.filter((gp) => gp.status === "PENDING").length,
    0
  );

  return (
    <PortalShell
      user={user}
      titleEn="আসসালামু আলাইকুম, অভিভাবক পোর্টাল • Guardian Portal"
      subtitleBn="ড্যাশবোর্ড / Overview • শিক্ষার্থীর দৈনিক হিফজ, খোরাকি ও গেটপাস তথ্য"
      dateLabel={`${dateInfo.hijriBn} • ${dateInfo.gregorianBn}`}
      notificationCount={pendingCount}
    >
      <GuardianWorkspaceClient initialData={initialData} />
    </PortalShell>
  );
}
