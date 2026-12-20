import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { safeRevalidateTag } from "@/lib/cache/public-queries";
import { requireApiPortalRoles } from "@/lib/portal/auth-guard";
import { evaluateFatwaWorkflowTransition } from "@/lib/portal/fatwa-workflow";
import {
  assertAllowedFields,
  parseSafeJsonBody,
  verifySameOrigin,
} from "@/lib/security/request-guard";
import { validateFatwaReviewPayload } from "@/lib/validation/mufti-workbench";
import { validateSafeEntityId } from "@/lib/validation/portal-ops";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  // Strictly CHIEF_MUFTI ONLY may request revision or apply official seal
  const auth = await requireApiPortalRoles(request, ["CHIEF_MUFTI"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const cleanId = validateSafeEntityId(decodeURIComponent(id));
  if (!cleanId) {
    return NextResponse.json({ error: "Fatwa not found" }, { status: 404 });
  }

  const bodyCheck = await parseSafeJsonBody(request, { maxBytes: 64 * 1024 });
  if (!bodyCheck.ok) return bodyCheck.response;

  const fieldsCheck = assertAllowedFields(bodyCheck.data, [
    "action",
    "answerBodyBn",
    "arabicHawalaRtl",
    "revisionNote",
  ]);
  if (!fieldsCheck.ok) return fieldsCheck.response;

  const parsed = validateFatwaReviewPayload(bodyCheck.data);
  if (!parsed.valid || !parsed.data) {
    return NextResponse.json(
      { error: parsed.error ?? "অবৈধ পর্যালোচনা তথ্য।" },
      { status: 400 }
    );
  }

  const { action, answerBodyBn, arabicHawalaRtl, revisionNote } = parsed.data;
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

  try {
    const existing = await prisma.fatwa.findUnique({
      where: { id: cleanId },
      select: {
        id: true,
        fatwaNumber: true,
        trackingCode: true,
        askerPhone: true,
        answerBodyBn: true,
        arabicHawalaRtl: true,
        status: true,
        makerId: true,
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Fatwa not found" }, { status: 404 });
    }

    const effectiveAnswer = (answerBodyBn ?? existing.answerBodyBn ?? "").trim();
    const effectiveHawala = (arabicHawalaRtl ?? existing.arabicHawalaRtl ?? "").trim();

    const evalRes = evaluateFatwaWorkflowTransition({
      currentStatus: existing.status,
      action,
      actorRole: auth.user.role,
      actorUserId: auth.user.id,
      makerId: existing.makerId,
      hasAnswerBody: effectiveAnswer.length >= 20,
      hasArabicHawala: effectiveHawala.length >= 10,
      hasRevisionNote: Boolean(revisionNote && revisionNote.length >= 5),
    });

    if (!evalRes.allowed || !evalRes.nextStatus) {
      return NextResponse.json(
        { error: evalRes.error ?? "পর্যালোচনা সিদ্ধান্ত অনুমোদিত নয়।" },
        { status: evalRes.httpStatus ?? 409 }
      );
    }

    const nextStatus = evalRes.nextStatus;
    const publishedAt =
      nextStatus === "PUBLISHED_WITH_SEAL" ? new Date() : null;

    const updated = await prisma.$transaction(async (tx) => {
      const atomic = await tx.fatwa.updateMany({
        where: {
          id: cleanId,
          status: "DRAFTED_BY_MUFTI_SANI",
        },
        data: {
          status: nextStatus,
          checkerId: auth.user.id,
          ...(effectiveAnswer ? { answerBodyBn: effectiveAnswer } : {}),
          ...(effectiveHawala ? { arabicHawalaRtl: effectiveHawala } : {}),
          ...(publishedAt ? { publishedAt } : {}),
        },
      });

      if (atomic.count === 0) return false;

      if (nextStatus === "PUBLISHED_WITH_SEAL") {
        if (existing.askerPhone) {
          await tx.smsLog.create({
            data: {
              phone: existing.askerPhone,
              category: "FATWA_PUBLISHED",
              message: `আসসালামু আলাইকুম। আপনার মাসআলা (${existing.trackingCode}) প্রধান মুফতির সিলমোহরসহ প্রকাশিত হয়েছে। ফতোয়া নং: ${existing.fatwaNumber}। - দারুল ইফতা, জামিয়া মাদ্রাসা`,
              status: "DELIVERED",
            },
          });
        }

        await tx.auditLog.create({
          data: {
            actorId: auth.user.id,
            actorRole: auth.user.role,
            action: "FATWA_PUBLISHED_WITH_SEAL",
            targetType: "Fatwa",
            targetId: cleanId,
            ipAddress: clientIp,
            metadata: {
              fatwaNumber: existing.fatwaNumber,
              trackingCode: existing.trackingCode,
              makerId: existing.makerId,
            },
          },
        });
      } else {
        await tx.auditLog.create({
          data: {
            actorId: auth.user.id,
            actorRole: auth.user.role,
            action: "FATWA_REVISION_REQUESTED",
            targetType: "Fatwa",
            targetId: cleanId,
            ipAddress: clientIp,
            metadata: {
              fatwaNumber: existing.fatwaNumber,
              revisionNote,
            },
          },
        });
      }

      return true;
    });

    if (!updated) {
      return NextResponse.json(
        { error: "ফতোয়াটি ইতোমধ্যে পর্যালোচনা বা প্রকাশিত হয়েছে।" },
        { status: 409 }
      );
    }

    if (nextStatus === "PUBLISHED_WITH_SEAL") {
      safeRevalidateTag("darul-ifta-archive");
    }

    return NextResponse.json(
      {
        ok: true,
        id: cleanId,
        fatwaNumber: existing.fatwaNumber,
        status: nextStatus,
        publishedAtIso: publishedAt ? publishedAt.toISOString() : null,
        checkerId: auth.user.id,
        checkerNameBn: auth.user.name,
        revisionNote: revisionNote ?? null,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Fatwa review error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "ফতোয়া পর্যালোচনায় সার্ভার ত্রুটি হয়েছে।" },
      { status: 500 }
    );
  }
}
