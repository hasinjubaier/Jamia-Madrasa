import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { toBanglaDigits } from "@/lib/hijri";
import { requireApiPortalRoles } from "@/lib/portal/auth-guard";
import { serializeGuardianGatepassItem } from "@/lib/portal/serializer";
import {
  assertAllowedFields,
  parseSafeJsonBody,
  verifySameOrigin,
} from "@/lib/security/request-guard";
import { validateGatepassRequestPayload } from "@/lib/validation/portal-ops";

export async function POST(request: NextRequest) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  const auth = await requireApiPortalRoles(request, ["GUARDIAN"]);
  if (!auth.ok) return auth.response;

  const bodyCheck = await parseSafeJsonBody(request);
  if (!bodyCheck.ok) return bodyCheck.response;

  const fieldsCheck = assertAllowedFields(bodyCheck.data, [
    "studentId",
    "leaveDays",
    "reason",
    "pickupPersonName",
  ]);
  if (!fieldsCheck.ok) return fieldsCheck.response;

  const parsed = validateGatepassRequestPayload(bodyCheck.data);
  if (!parsed.valid || !parsed.data) {
    return NextResponse.json(
      { error: parsed.error ?? "সঠিক গেটপাস তথ্য পূরণ করুন।" },
      { status: 400 }
    );
  }

  const { studentId, leaveDays, reason, pickupPersonName } = parsed.data;
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

  try {
    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        rollNumber: true,
        nameBn: true,
        guardianId: true,
        isActive: true,
      },
    });

    if (!student || !student.isActive) {
      return NextResponse.json(
        { error: "শিক্ষার্থী খুঁজে পাওয়া যায়নি। (Student not found)" },
        { status: 404 }
      );
    }

    // Strict IDOR ownership invariant
    if (student.guardianId !== auth.user.id) {
      return NextResponse.json(
        {
          error:
            "অননুমোদিত প্রবেশ: আপনি কেবল আপনার নিজস্ব সন্তানের জন্য গেটপাস আবেদন করতে পারবেন। (Forbidden IDOR)",
        },
        { status: 403 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const gatepass = await tx.gatepassRequest.create({
        data: {
          studentId: student.id,
          requestedByName: pickupPersonName,
          reason,
          leaveDays,
          makerUstadName: `অভিভাবক: ${auth.user.name}`,
          status: "PENDING",
          guardianSmsSent: true,
        },
      });

      await tx.smsLog.create({
        data: {
          phone: auth.user.phone,
          category: "GATEPASS_REQUESTED",
          message: `গেটপাস আবেদন গৃহীত — ${student.nameBn} (${toBanglaDigits(leaveDays)} দিন)। উস্তাদ ও নাযেমে তালীমাত অনুমোদনের পর SMS-এ জানানো হবে। - জামিয়া মাদ্রাসা`,
          status: "DELIVERED",
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "GATEPASS_REQUESTED",
          targetType: "GatepassRequest",
          targetId: gatepass.id,
          ipAddress: clientIp,
          metadata: {
            studentId: student.id,
            leaveDays,
            requestedByName: pickupPersonName,
          },
        },
      });

      return gatepass;
    });

    return NextResponse.json(
      {
        ok: true,
        gatepass: serializeGuardianGatepassItem({
          id: created.id,
          studentId: student.id,
          studentNameBn: student.nameBn,
          rollNumber: student.rollNumber,
          requestedByName: created.requestedByName,
          reason: created.reason,
          leaveDays: created.leaveDays,
          status: created.status,
          createdAt: created.createdAt,
        }),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Guardian gatepass submit error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "গেটপাস আবেদন সংরক্ষণে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
