import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { requirePortalRole } from "@/lib/auth/rbac";
import { TOP_ADMIN_ROLES } from "@/lib/auth/rbac-rules";
import { getBilingualHijriDate } from "@/lib/hijri";
import { PortalShell } from "@/components/portal/PortalShell";
import {
  AdminOverviewClient,
  type AdminOverviewLogItem,
} from "@/components/portal/admin/AdminOverviewClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "প্রশাসনিক কমান্ড সেন্টার | Admin Portal — জামিয়া মাদ্রাসা",
  },
  robots: { index: false, follow: false },
};

export default async function AdminPortalPage() {
  const user = await requirePortalRole("/portal/admin");
  const dateInfo = getBilingualHijriDate();
  const canManageUsersAndAdmissions = (
    TOP_ADMIN_ROLES as readonly string[]
  ).includes(user.role);

  const [
    studentsRes,
    pendingAdmissionsRes,
    donationsRes,
    pendingFatwasRes,
    activeUsersRes,
    recentLogsRes,
  ] = await Promise.allSettled([
    prisma.student.count({ where: { isActive: true } }),
    prisma.admissionApplication.count({ where: { status: "PENDING_EXAM" } }),
    prisma.donation.aggregate({
      where: { status: "AUTO_VERIFIED" },
      _sum: { amountBdt: true },
    }),
    prisma.fatwa.count({
      where: {
        status: {
          in: [
            "INCOMING_QUESTION",
            "DRAFTED_BY_MUFTI_SANI",
            "REVISION_REQUESTED",
          ],
        },
      },
    }),
    canManageUsersAndAdmissions
      ? prisma.user.count({ where: { isActive: true } })
      : Promise.resolve(0),
    canManageUsersAndAdmissions
      ? prisma.auditLog.findMany({
          orderBy: { createdAt: "desc" },
          take: 6,
          select: {
            id: true,
            actorRole: true,
            action: true,
            targetType: true,
            createdAt: true,
          },
        })
      : Promise.resolve([]),
  ]);

  const activeStudentsCount =
    studentsRes.status === "fulfilled" ? studentsRes.value : 0;
  const pendingAdmissionsCount =
    pendingAdmissionsRes.status === "fulfilled"
      ? pendingAdmissionsRes.value
      : 0;
  const verifiedLillahZakatBdt =
    donationsRes.status === "fulfilled"
      ? (donationsRes.value._sum.amountBdt ?? 0)
      : 0;
  const pendingFatwasCount =
    pendingFatwasRes.status === "fulfilled" ? pendingFatwasRes.value : 0;
  const activeUsersCount =
    activeUsersRes.status === "fulfilled" ? activeUsersRes.value : 0;

  const recentLogs: AdminOverviewLogItem[] =
    recentLogsRes.status === "fulfilled"
      ? recentLogsRes.value.map((log) => ({
          id: log.id,
          actorRole: log.actorRole,
          action: log.action,
          targetType: log.targetType,
          createdAtLabel: log.createdAt.toISOString().slice(0, 16).replace("T", " "),
        }))
      : [];

  return (
    <PortalShell
      user={user}
      titleEn="Enterprise Administration Command Center"
      subtitleBn="প্রশাসনিক ড্যাশবোর্ড — ব্যবহারকারী, ভর্তি, শরয়ি হিসাব, ফতোয়া ও অডিট নিয়ন্ত্রণ"
      dateLabel={`${dateInfo.hijriBn} • ${dateInfo.gregorianBn}`}
      notificationCount={pendingAdmissionsCount}
    >
      <AdminOverviewClient
        canManageUsersAndAdmissions={canManageUsersAndAdmissions}
        stats={{
          activeStudentsCount,
          pendingAdmissionsCount,
          verifiedLillahZakatBdt,
          pendingFatwasCount,
          activeUsersCount,
        }}
        recentLogs={recentLogs}
      />
    </PortalShell>
  );
}
