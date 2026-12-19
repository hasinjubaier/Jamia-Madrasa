import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { getBilingualHijriDate } from "@/lib/hijri";
import { requirePortalRole } from "@/lib/auth/rbac";
import { serializeWorkbenchFatwa } from "@/lib/portal/mufti-serializer";
import { PortalShell } from "@/components/portal/PortalShell";
import { MuftiWorkbenchClient } from "@/components/portal/mufti/MuftiWorkbenchClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "দারুল ইফতা মেকার-চেকার ওয়ার্কবেঞ্চ | Darul Ifta Workbench — জামিয়া মাদ্রাসা",
  },
  robots: { index: false, follow: false },
};

async function loadMuftiWorkbenchData() {
  const [fatwasRes] = await Promise.allSettled([
    prisma.fatwa.findMany({
      orderBy: [{ createdAt: "desc" }],
      take: 60,
      select: {
        id: true,
        fatwaNumber: true,
        trackingCode: true,
        category: true,
        askerName: true,
        askerPhone: true,
        questionTitleBn: true,
        questionBodyBn: true,
        answerBodyBn: true,
        arabicHawalaRtl: true,
        status: true,
        makerId: true,
        checkerId: true,
        hijriDateLabel: true,
        publishedAt: true,
        createdAt: true,
        maker: { select: { name: true } },
        checker: { select: { name: true } },
      },
    }),
  ]);

  const rawFatwas = fatwasRes.status === "fulfilled" ? fatwasRes.value : [];
  const revisionTargetIds = rawFatwas
    .filter((f) => f.status === "REVISION_REQUESTED")
    .map((f) => f.id);

  const revisionLogs =
    revisionTargetIds.length > 0
      ? await prisma.auditLog
          .findMany({
            where: {
              targetType: "Fatwa",
              targetId: { in: revisionTargetIds },
              action: "FATWA_REVISION_REQUESTED",
            },
            orderBy: { createdAt: "desc" },
            select: { targetId: true, metadata: true },
          })
          .catch(() => [])
      : [];

  const revisionNoteMap = new Map<string, string>();
  for (const log of revisionLogs) {
    if (revisionNoteMap.has(log.targetId)) continue;
    const meta = log.metadata as Record<string, unknown> | null;
    if (meta && typeof meta.revisionNote === "string") {
      revisionNoteMap.set(log.targetId, meta.revisionNote);
    }
  }

  return rawFatwas.map((row) =>
    serializeWorkbenchFatwa({
      ...row,
      revisionNote: revisionNoteMap.get(row.id) ?? null,
    })
  );
}

export default async function MuftiPortalPage() {
  const user = await requirePortalRole("/portal/mufti");
  const dateInfo = getBilingualHijriDate();
  const fatwas = await loadMuftiWorkbenchData();

  const awaitingSealCount = fatwas.filter(
    (f) => f.status === "DRAFTED_BY_MUFTI_SANI"
  ).length;

  const greetingTitle =
    user.role === "CHIEF_MUFTI"
      ? "আসসালামু আলাইকুম, প্রধান মুফতি সাহেব • Chief Mufti"
      : "আসসালামু আলাইকুম, মুফতিয়ে সানী সাহেব • Mufti-e-Sani";

  return (
    <PortalShell
      user={user}
      titleEn={greetingTitle}
      subtitleBn="দারুল ইফতা মেকার-চেকার ওয়ার্কবেঞ্চ • Darul Ifta Approval Workbench"
      dateLabel={`${dateInfo.hijriBn} • ${dateInfo.gregorianBn}`}
      notificationCount={awaitingSealCount}
    >
      <MuftiWorkbenchClient
        initialFatwas={fatwas}
        currentUserId={user.id}
        currentUserRole={user.role}
        currentUserName={user.nameBn}
      />
    </PortalShell>
  );
}
