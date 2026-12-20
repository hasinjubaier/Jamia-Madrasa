import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { requireApiPortalRoles } from "@/lib/portal/auth-guard";
import { evaluateFatwaWorkflowTransition } from "@/lib/portal/fatwa-workflow";
import {
  assertAllowedFields,
  parseSafeJsonBody,
  verifySameOrigin,
} from "@/lib/security/request-guard";
import { validateFatwaDraftPayload } from "@/lib/validation/mufti-workbench";
import { validateSafeEntityId } from "@/lib/validation/portal-ops";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  const auth = await requireApiPortalRoles(request, ["MUFTI_SANI"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const cleanId = validateSafeEntityId(decodeURIComponent(id));
  if (!cleanId) {
    return NextResponse.json({ error: "Fatwa not found" }, { status: 404 });
  }

  const bodyCheck = await parseSafeJsonBody(request, { maxBytes: 64 * 1024 });
  if (!bodyCheck.ok) return bodyCheck.response;

  const fieldsCheck = assertAllowedFields(bodyCheck.data, [
    "answerBodyBn",
    "arabicHawalaRtl",
  ]);
  if (!fieldsCheck.ok) return fieldsCheck.response;

  const parsed = validateFatwaDraftPayload(bodyCheck.data);
  if (!parsed.valid || !parsed.data) {
    return NextResponse.json(
      { error: parsed.error ?? "সঠিক বাংলা সমাধান ও আরবি হাওয়ালা দিন।" },
      { status: 400 }
    );
  }

  const { answerBodyBn, arabicHawalaRtl } = parsed.data;
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

  try {
    const existing = await prisma.fatwa.findUnique({
      where: { id: cleanId },
      select: {
        id: true,
        fatwaNumber: true,
        status: true,
        makerId: true,
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Fatwa not found" }, { status: 404 });
    }

    const evalRes = evaluateFatwaWorkflowTransition({
      currentStatus: existing.status,
      action: "SUBMIT_DRAFT",
      actorRole: auth.user.role,
      actorUserId: auth.user.id,
      makerId: existing.makerId,
      hasAnswerBody: true,
      hasArabicHawala: true,
    });

    if (!evalRes.allowed || !evalRes.nextStatus) {
      return NextResponse.json(
        { error: evalRes.error ?? "খসড়া জমা অনুমোদিত নয়।" },
        { status: evalRes.httpStatus ?? 409 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const res = await tx.fatwa.updateMany({
        where: {
          id: cleanId,
          status: { in: ["INCOMING_QUESTION", "REVISION_REQUESTED"] },
        },
        data: {
          answerBodyBn,
          arabicHawalaRtl,
          makerId: auth.user.id,
          status: "DRAFTED_BY_MUFTI_SANI",
        },
      });

      if (res.count === 0) return false;

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "FATWA_DRAFT_SUBMITTED",
          targetType: "Fatwa",
          targetId: cleanId,
          ipAddress: clientIp,
          metadata: {
            fatwaNumber: existing.fatwaNumber,
            previousStatus: existing.status,
            nextStatus: "DRAFTED_BY_MUFTI_SANI",
          },
        },
      });

      return true;
    });

    if (!updated) {
      return NextResponse.json(
        { error: "ফতোয়ার অবস্থা পরিবর্তিত হয়েছে। পেজ রিফ্রেশ করে চেষ্টা করুন।" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        id: cleanId,
        fatwaNumber: existing.fatwaNumber,
        status: "DRAFTED_BY_MUFTI_SANI",
        makerId: auth.user.id,
        makerNameBn: auth.user.name,
        answerBodyBn,
        arabicHawalaRtl,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Fatwa draft submit error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "ফতোয়া খসড়া সংরক্ষণে সার্ভার ত্রুটি হয়েছে।" },
      { status: 500 }
    );
  }
}
