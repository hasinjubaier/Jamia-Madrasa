import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { toBanglaDigits } from "@/lib/hijri";
import {
  ACADEMIC_OPS_ROLES,
  requireApiPortalRoles,
} from "@/lib/portal/auth-guard";
import { evaluateGatepassDecision } from "@/lib/portal/gatepass-workflow";
import {
  assertAllowedFields,
  parseSafeJsonBody,
  verifySameOrigin,
} from "@/lib/security/request-guard";
import {
  validateGatepassDecisionPayload,
  validateSafeEntityId,
} from "@/lib/validation/portal-ops";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  const auth = await requireApiPortalRoles(request, ACADEMIC_OPS_ROLES);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const cleanId = validateSafeEntityId(decodeURIComponent(id));
  if (!cleanId) {
    return NextResponse.json(
      { error: "গেটপাস আবেদন পাওয়া যায়নি। (Not found)" },
      { status: 404 }
    );
  }

  const bodyCheck = await parseSafeJsonBody(request);
  if (!bodyCheck.ok) return bodyCheck.response;

  const fieldsCheck = assertAllowedFields(bodyCheck.data, [
    "action",
    "remark",
  ]);
  if (!fieldsCheck.ok) return fieldsCheck.response;

  const parsed = validateGatepassDecisionPayload(bodyCheck.data);
  if (!parsed.valid || !parsed.data) {
    return NextResponse.json(
      { error: parsed.error ?? "অবৈধ সিদ্ধান্ত অনুরোধ।" },
      { status: 400 }
    );
  }

  const { action, remark } = parsed.data;
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

  try {
    const [gatepass, makerAudit] = await Promise.all([
      prisma.gatepassRequest.findUnique({
        where: { id: cleanId },
        select: {
          id: true,
          studentId: true,
          status: true,
          leaveDays: true,
          makerUstadName: true,
          student: {
            select: {
              nameBn: true,
              rollNumber: true,
              guardian: { select: { phone: true } },
            },
          },
        },
      }),
      prisma.auditLog.findFirst({
        where: {
          targetType: "GatepassRequest",
          targetId: cleanId,
          action: "GATEPASS_REQUESTED",
        },
        orderBy: { createdAt: "desc" },
        select: { actorId: true },
      }),
    ]);

    if (!gatepass) {
      return NextResponse.json(
        { error: "গেটপাস আবেদন খুঁজে পাওয়া যায়নি। (Not found)" },
        { status: 404 }
      );
    }

    const decisionCheck = evaluateGatepassDecision({
      currentStatus: gatepass.status,
      action,
      makerUserId: makerAudit?.actorId ?? null,
      checkerUserId: auth.user.id,
      makerName: gatepass.makerUstadName,
      checkerName: auth.user.name,
    });

    if (!decisionCheck.allowed || !decisionCheck.nextStatus) {
      return NextResponse.json(
        { error: decisionCheck.error ?? "সিদ্ধান্ত প্রক্রিয়া অনুমোদিত নয়।" },
        { status: decisionCheck.httpStatus ?? 409 }
      );
    }

    const nextStatus = decisionCheck.nextStatus;

    const updated = await prisma.$transaction(async (tx) => {
      const atomic = await tx.gatepassRequest.updateMany({
        where: { id: cleanId, status: "PENDING" },
        data: {
          status: nextStatus,
          approvedById: auth.user.id,
          guardianSmsSent: true,
        },
      });

      if (atomic.count === 0) {
        return false;
      }

      if (gatepass.student.guardian?.phone) {
        const smsCategory =
          nextStatus === "APPROVED"
            ? "GATEPASS_APPROVED"
            : "GATEPASS_REJECTED";
        const smsMessage =
          nextStatus === "APPROVED"
            ? `গেটপাস অনুমোদন — ${gatepass.student.nameBn} (${gatepass.student.rollNumber}): ${toBanglaDigits(gatepass.leaveDays)} দিনের ছুটি মঞ্জুর হয়েছে। অনুমোদনকারী: ${auth.user.name}। - জামিয়া মাদ্রাসা`
            : `গেটপাস বাতিল — ${gatepass.student.nameBn}: ছুটি আবেদন অনুমোদিত হয়নি${remark ? ` (${remark})` : ""}। - জামিয়া মাদ্রাসা`;

        await tx.smsLog.create({
          data: {
            phone: gatepass.student.guardian.phone,
            category: smsCategory,
            message: smsMessage,
            status: "DELIVERED",
          },
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action:
            nextStatus === "APPROVED"
              ? "GATEPASS_APPROVED"
              : "GATEPASS_REJECTED",
          targetType: "GatepassRequest",
          targetId: cleanId,
          ipAddress: clientIp,
          metadata: {
            studentId: gatepass.studentId,
            decision: nextStatus,
            remark,
          },
        },
      });

      return true;
    });

    if (!updated) {
      return NextResponse.json(
        { error: "এই গেটপাসের ওপর ইতোমধ্যে সিদ্ধান্ত নেওয়া হয়েছে।" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        id: cleanId,
        status: nextStatus,
        approverName: auth.user.name,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Gatepass decision error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "গেটপাস সিদ্ধান্ত প্রক্রিয়ায় সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
