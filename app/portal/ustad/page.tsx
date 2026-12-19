import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { getBilingualHijriDate } from "@/lib/hijri";
import { requirePortalRole } from "@/lib/auth/rbac";
import { serializeUstadWorkspaceData } from "@/lib/portal/serializer";
import { PortalShell } from "@/components/portal/PortalShell";
import { UstadWorkspaceClient } from "@/components/portal/ustad/UstadWorkspaceClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "উস্তাদ ও হিফজ অপারেশন পোর্টাল | Ustad Portal — জামিয়া মাদ্রাসা",
  },
  robots: { index: false, follow: false },
};

async function loadUstadDashboard(userId: string, userName: string) {
  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [
    departmentsRes,
    studentsRes,
    pendingRes,
    recentRes,
    weeklyLogsRes,
  ] = await Promise.allSettled([
    prisma.department.findMany({
      orderBy: { displayOrder: "asc" },
      select: { id: true, slug: true, nameBn: true, nameEn: true },
    }),
    prisma.student.findMany({
      where: { isActive: true },
      orderBy: [{ department: { displayOrder: "asc" } }, { rollNumber: "asc" }],
      take: 50,
      select: {
        id: true,
        rollNumber: true,
        nameBn: true,
        nameEn: true,
        section: true,
        residentialType: true,
        isLillahOrphan: true,
        department: {
          select: { id: true, slug: true, nameBn: true, nameEn: true },
        },
        guardian: {
          select: { phone: true },
        },
        hifzLogs: {
          orderBy: { logDate: "desc" },
          take: 1,
          select: {
            sabaqPara: true,
            sabaqPage: true,
            satSabaqGrade: true,
            amukhtaAmount: true,
            attendance: true,
            ustadRemark: true,
            logDate: true,
          },
        },
      },
    }),
    prisma.gatepassRequest.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      take: 25,
      select: {
        id: true,
        studentId: true,
        requestedByName: true,
        reason: true,
        leaveDays: true,
        makerUstadName: true,
        status: true,
        createdAt: true,
        student: {
          select: {
            nameBn: true,
            nameEn: true,
            rollNumber: true,
            department: { select: { nameBn: true } },
          },
        },
        approvedBy: { select: { name: true } },
      },
    }),
    prisma.gatepassRequest.findMany({
      where: { status: { in: ["APPROVED", "REJECTED"] } },
      orderBy: { updatedAt: "desc" },
      take: 8,
      select: {
        id: true,
        studentId: true,
        requestedByName: true,
        reason: true,
        leaveDays: true,
        makerUstadName: true,
        status: true,
        createdAt: true,
        student: {
          select: {
            nameBn: true,
            nameEn: true,
            rollNumber: true,
            department: { select: { nameBn: true } },
          },
        },
        approvedBy: { select: { name: true } },
      },
    }),
    prisma.hifzSabaqLog.count({
      where: { logDate: { gte: sevenDaysAgo } },
    }),
  ]);

  const departments =
    departmentsRes.status === "fulfilled" ? departmentsRes.value : [];
  const students = studentsRes.status === "fulfilled" ? studentsRes.value : [];
  const pendingGatepassesRaw =
    pendingRes.status === "fulfilled" ? pendingRes.value : [];
  const recentDecisionsRaw =
    recentRes.status === "fulfilled" ? recentRes.value : [];
  const weeklySabaqLogsCount =
    weeklyLogsRes.status === "fulfilled" ? weeklyLogsRes.value : 0;

  const pendingIds = pendingGatepassesRaw.map((p) => p.id);
  const makerAudits =
    pendingIds.length > 0
      ? await prisma.auditLog
          .findMany({
            where: {
              targetType: "GatepassRequest",
              targetId: { in: pendingIds },
              action: "GATEPASS_REQUESTED",
            },
            select: { targetId: true, actorId: true },
          })
          .catch(() => [])
      : [];

  const makerByGatepassId = new Map(
    makerAudits.map((a) => [a.targetId, a.actorId])
  );

  const initialData = serializeUstadWorkspaceData({
    departments,
    students,
    pendingGatepasses: pendingGatepassesRaw.map((gp) => ({
      ...gp,
      makerUserId: makerByGatepassId.get(gp.id) ?? null,
    })),
    recentGatepassDecisions: recentDecisionsRaw,
    weeklySabaqLogsCount,
    currentUserId: userId,
    currentUserName: userName,
  });

  return { initialData, todayIso };
}

export default async function UstadPortalPage() {
  const user = await requirePortalRole("/portal/ustad");
  const dateInfo = getBilingualHijriDate();
  const { initialData, todayIso } = await loadUstadDashboard(
    user.id,
    user.nameBn
  );

  return (
    <PortalShell
      user={user}
      titleEn={`আসসালামু আলাইকুম, ${user.nameBn} • Ustad Operations`}
      subtitleBn="উস্তাদ ও হিফজ ক্লাসরুম পোর্টাল • Jamia Madrasa Academic Control Center"
      dateLabel={`${dateInfo.hijriBn} • ${dateInfo.gregorianBn}`}
      notificationCount={initialData.kpis.pendingGatepassesCount}
    >
      <UstadWorkspaceClient initialData={initialData} todayIso={todayIso} />
    </PortalShell>
  );
}
