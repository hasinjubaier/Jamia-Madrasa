import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { requirePortalRole } from "@/lib/auth/rbac";
import { getBilingualHijriDate } from "@/lib/hijri";
import { maskPhonePublic } from "@/lib/validation/donation";
import { PortalShell } from "@/components/portal/PortalShell";
import {
  AdmissionsCmsClient,
  type AdminAdmissionItem,
  type AdminLibraryItem,
  type AdminNoticeItem,
} from "@/components/portal/admin/AdmissionsCmsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute:
      "ভর্তি অনুমোদন ও নোটিশ CMS | Admissions & Notice CMS — জামিয়া মাদ্রাসা",
  },
  robots: { index: false, follow: false },
};

export default async function AdminAdmissionsCmsPage() {
  const adminUser = await requirePortalRole("/portal/admin/admissions");
  const dateInfo = getBilingualHijriDate();

  const [admissionsRes, noticesRes, libraryRes] = await Promise.allSettled([
    prisma.admissionApplication.findMany({
      orderBy: [{ createdAt: "desc" }],
      select: {
        id: true,
        rollNumber: true,
        hijriSession: true,
        studentNameBn: true,
        studentNameEn: true,
        residentialType: true,
        guardianName: true,
        guardianPhone: true,
        previousMadrasa: true,
        status: true,
        createdAt: true,
        department: { select: { nameBn: true } },
      },
      take: 150,
    }),
    prisma.notice.findMany({
      orderBy: [{ isPinned: "desc" }, { publishedAt: "desc" }],
      take: 80,
    }),
    prisma.digitalLibraryItem.findMany({
      orderBy: [{ createdAt: "desc" }],
      take: 80,
    }),
  ]);

  const initialAdmissions: AdminAdmissionItem[] =
    admissionsRes.status === "fulfilled"
      ? admissionsRes.value.map((app) => ({
          id: app.id,
          rollNumber: app.rollNumber,
          hijriSession: app.hijriSession,
          studentNameBn: app.studentNameBn,
          studentNameEn: app.studentNameEn,
          departmentNameBn: app.department.nameBn,
          residentialType: app.residentialType,
          guardianName: app.guardianName,
          maskedGuardianPhone: maskPhonePublic(app.guardianPhone),
          previousMadrasa: app.previousMadrasa,
          status: app.status,
          createdAtIso: app.createdAt.toISOString(),
        }))
      : [];

  const initialNotices: AdminNoticeItem[] =
    noticesRes.status === "fulfilled"
      ? noticesRes.value.map((n) => ({
          id: n.id,
          titleBn: n.titleBn,
          summaryBn: n.summaryBn,
          category: n.category,
          hijriDateLabel: n.hijriDateLabel,
          pdfUrl: n.pdfUrl,
          isPinned: n.isPinned,
          publishedAtIso: n.publishedAt.toISOString(),
        }))
      : [];

  const initialLibraryItems: AdminLibraryItem[] =
    libraryRes.status === "fulfilled"
      ? libraryRes.value.map((item) => ({
          id: item.id,
          type: item.type,
          titleBn: item.titleBn,
          authorOrSpeaker: item.authorOrSpeaker,
          resourceUrl: item.resourceUrl,
          metaLabel: item.metaLabel,
          createdAtIso: item.createdAt.toISOString(),
        }))
      : [];

  const pendingCount = initialAdmissions.filter(
    (a) => a.status === "PENDING_EXAM"
  ).length;

  return (
    <PortalShell
      user={adminUser}
      titleEn="Admissions Approval & Notice/Library CMS"
      subtitleBn="ভর্তি অনুমোদন ও নোটিশ/ডিজিটাল লাইব্রেরি পরিচালনা — জামিয়া মাদ্রাসা অ্যাডমিন পোর্টাল"
      dateLabel={`${dateInfo.hijriBn} • ${dateInfo.gregorianBn}`}
      notificationCount={pendingCount}
    >
      <AdmissionsCmsClient
        initialAdmissions={initialAdmissions}
        initialNotices={initialNotices}
        initialLibraryItems={initialLibraryItems}
      />
    </PortalShell>
  );
}
