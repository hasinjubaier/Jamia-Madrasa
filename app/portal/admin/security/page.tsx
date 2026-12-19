import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { getBilingualHijriDate } from "@/lib/hijri";
import { requirePortalRole } from "@/lib/auth/rbac";
import {
  RBAC_PERMISSION_MATRIX,
  serializeAuditLogRow,
} from "@/lib/portal/security-audit";
import { PortalShell } from "@/components/portal/PortalShell";
import { SecurityAuditClient } from "@/components/portal/admin/SecurityAuditClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute:
      "নিরাপত্তা ও অডিট লগ | Security & Immutable Audit — জামিয়া মাদ্রাসা",
  },
  robots: { index: false, follow: false },
};

async function loadSecurityAuditPageData() {
  const [
    auditLogsRes,
    totalAuditCountRes,
    activeUsersRes,
    twoFaCountRes,
    admissionsRes,
  ] = await Promise.allSettled([
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      select: {
        id: true,
        actorRole: true,
        action: true,
        targetType: true,
        targetId: true,
        ipAddress: true,
        createdAt: true,
        actor: { select: { name: true } },
      },
    }),
    prisma.auditLog.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({ where: { isActive: true, is2faEnabled: true } }),
    prisma.admissionApplication.count(),
  ]);

  const rawAudits =
    auditLogsRes.status === "fulfilled" ? auditLogsRes.value : [];
  const totalAuditCount =
    totalAuditCountRes.status === "fulfilled" ? totalAuditCountRes.value : 0;
  const activeUsersCount =
    activeUsersRes.status === "fulfilled" ? activeUsersRes.value : 0;
  const twoFaEnabledCount =
    twoFaCountRes.status === "fulfilled" ? twoFaCountRes.value : 0;
  const piiEncryptedAdmissionsCount =
    admissionsRes.status === "fulfilled" ? admissionsRes.value : 0;

  return {
    auditRows: rawAudits.map(serializeAuditLogRow),
    totalAuditCount,
    activeUsersCount,
    twoFaEnabledCount,
    piiEncryptedAdmissionsCount,
  };
}

export default async function AdminSecurityPage() {
  const user = await requirePortalRole("/portal/admin/security");
  const dateInfo = getBilingualHijriDate();
  const data = await loadSecurityAuditPageData();

  return (
    <PortalShell
      user={user}
      titleEn="আসসালামু আলাইকুম, নিরাপত্তা ও অডিট লগ • Security & Audit Trail"
      subtitleBn="জামিয়া মাদ্রাসা সিস্টেম সিকিউরিটি পোর্টাল • RBAC Matrix & Append-Only Audit Log"
      dateLabel={`${dateInfo.hijriBn} • ${dateInfo.gregorianBn}`}
    >
      <SecurityAuditClient
        rbacMatrix={RBAC_PERMISSION_MATRIX}
        auditRows={data.auditRows}
        totalAuditCount={data.totalAuditCount}
        activeUsersCount={data.activeUsersCount}
        twoFaEnabledCount={data.twoFaEnabledCount}
        piiEncryptedAdmissionsCount={data.piiEncryptedAdmissionsCount}
      />
    </PortalShell>
  );
}
