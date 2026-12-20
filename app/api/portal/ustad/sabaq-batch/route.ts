import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { toBanglaDigits } from "@/lib/hijri";
import { safeRevalidateTag } from "@/lib/cache/public-queries";
import {
  ACADEMIC_OPS_ROLES,
  requireApiPortalRoles,
} from "@/lib/portal/auth-guard";
import {
  assertAllowedFields,
  parseSafeJsonBody,
  verifySameOrigin,
} from "@/lib/security/request-guard";
import { validateSabaqBatchPayload } from "@/lib/validation/portal-ops";

export async function POST(request: NextRequest) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  const auth = await requireApiPortalRoles(request, ACADEMIC_OPS_ROLES);
  if (!auth.ok) return auth.response;

  const bodyCheck = await parseSafeJsonBody(request, { maxBytes: 64 * 1024 });
  if (!bodyCheck.ok) return bodyCheck.response;

  const fieldsCheck = assertAllowedFields(bodyCheck.data, [
    "entries",
    "sendGuardianSms",
    "logDate",
  ]);
  if (!fieldsCheck.ok) return fieldsCheck.response;

  const parsed = validateSabaqBatchPayload(bodyCheck.data);
  if (!parsed.valid || !parsed.data) {
    return NextResponse.json(
      { error: parsed.error ?? "অবৈধ সবক ব্যাচ তথ্য।" },
      { status: 400 }
    );
  }

  const { entries, sendGuardianSms, logDate } = parsed.data;
  const studentIds = entries.map((e) => e.studentId);
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

  try {
    const foundStudents = await prisma.student.findMany({
      where: {
        id: { in: studentIds },
        isActive: true,
      },
      select: {
        id: true,
        nameBn: true,
        guardian: { select: { phone: true } },
      },
    });

    if (foundStudents.length !== studentIds.length) {
      return NextResponse.json(
        {
          error:
            "তালিকার এক বা একাধিক সক্রিয় শিক্ষার্থী ডাটাবেজে পাওয়া যায়নি। (Student not found)",
        },
        { status: 404 }
      );
    }

    const studentMap = new Map(foundStudents.map((s) => [s.id, s]));

    const result = await prisma.$transaction(async (tx) => {
      const savedLogIds: string[] = [];
      let smsCount = 0;

      for (const entry of entries) {
        const studentInfo = studentMap.get(entry.studentId)!;
        const pageLabel = `পৃষ্ঠা ${toBanglaDigits(entry.sabaqPage)}`;

        const createdLog = await tx.hifzSabaqLog.create({
          data: {
            studentId: entry.studentId,
            ustadId: auth.user.id,
            logDate,
            sabaqPara: entry.sabaqPara,
            sabaqPage: pageLabel,
            satSabaqGrade: entry.satSabaqGrade,
            amukhtaAmount: entry.amukhtaAmount,
            attendance: entry.isPresent ? "PRESENT" : "ABSENT",
            ustadRemark: entry.ustadRemark,
            smsSent: sendGuardianSms,
          },
          select: { id: true },
        });
        savedLogIds.push(createdLog.id);

        if (sendGuardianSms && studentInfo.guardian?.phone) {
          const attendanceText = entry.isPresent
            ? `সবক: পারা ${toBanglaDigits(entry.sabaqPara)}, ${pageLabel} (${entry.satSabaqGrade})`
            : "আজ ক্লাসে অনুপস্থিত ছিল";

          await tx.smsLog.create({
            data: {
              phone: studentInfo.guardian.phone,
              category: "HIFZ_DAILY_REPORT",
              message: `আসসালামু আলাইকুম। আপনার সন্তান ${studentInfo.nameBn}-এর দৈনিক আপডেট: ${attendanceText}। - জামিয়া মাদ্রাসা`,
              status: "DELIVERED",
            },
          });
          smsCount += 1;
        }
      }

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "SABAQ_BATCH_SAVED",
          targetType: "HifzSabaqLog",
          targetId: savedLogIds[0] ?? auth.user.id,
          ipAddress: clientIp,
          metadata: {
            savedCount: savedLogIds.length,
            smsCount,
            sendGuardianSms,
            logDateIso: logDate.toISOString(),
            studentIds,
          },
        },
      });

      return { savedLogIds, smsCount };
    });

    safeRevalidateTag("results-meta");

    return NextResponse.json(
      {
        ok: true,
        savedCount: result.savedLogIds.length,
        smsCount: result.smsCount,
        savedLogIds: result.savedLogIds,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Sabaq batch save error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "দৈনিক সবক ব্যাচ সংরক্ষণে সার্ভার ত্রুটি হয়েছে।" },
      { status: 500 }
    );
  }
}
