import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog, withDbRetry } from "@/lib/prisma";
import {
  generateNumericOtp,
  getSandboxOtpHint,
  hashOtp,
  OTP_RESEND_COOLDOWN_SECONDS,
  OTP_TTL_SECONDS,
} from "@/lib/auth/otp";
import { checkPersistentOtpGuard } from "@/lib/auth/rate-limit";
import { signActivationToken } from "@/lib/auth/session-edge";
import {
  assertAllowedFields,
  getSafeClientIp,
  parseSafeJsonBody,
  verifySameOrigin,
} from "@/lib/security/request-guard";
import {
  GENERIC_ACTIVATION_ERROR,
  validateGuardianActivationRequestPayload,
} from "@/lib/validation/admin-provisioning";
import { maskPhonePublic } from "@/lib/validation/donation";

export async function POST(request: NextRequest) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  const bodyCheck = await parseSafeJsonBody(request);
  if (!bodyCheck.ok) return bodyCheck.response;

  const fieldsCheck = assertAllowedFields(bodyCheck.data, [
    "rollNumber",
    "phone",
  ]);
  if (!fieldsCheck.ok) return fieldsCheck.response;

  const rawRoll =
    typeof bodyCheck.data.rollNumber === "string" ? bodyCheck.data.rollNumber : "";
  const rawPhone =
    typeof bodyCheck.data.phone === "string" ? bodyCheck.data.phone : "";
  if (rawRoll.length > 40 || rawPhone.length > 32) {
    return NextResponse.json(
      { error: "রোল নম্বর বা মোবাইল নম্বরের দৈর্ঘ্য সীমা অতিক্রম করেছে।" },
      { status: 400 }
    );
  }

  const clientIp = getSafeClientIp(request);
  const throttle = await checkPersistentOtpGuard({
    kind: "ACTIVATE_REQUEST",
    clientIp,
  });
  if (!throttle.allowed) {
    return NextResponse.json(
      { error: "অতিরিক্ত অনুরোধ পাঠানো হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" },
      {
        status: 429,
        headers: { "Retry-After": String(throttle.retryAfterSeconds) },
      }
    );
  }

  const parsed = validateGuardianActivationRequestPayload(bodyCheck.data);
  if (!parsed.valid || !parsed.data) {
    return NextResponse.json(
      { error: GENERIC_ACTIVATION_ERROR },
      { status: 401 }
    );
  }

  const { rollNumber, phone } = parsed.data;

  try {
    const student = await withDbRetry(() =>
      prisma.student.findFirst({
        where: {
          rollNumber: { equals: rollNumber, mode: "insensitive" },
          isActive: true,
        },
        select: {
          id: true,
          rollNumber: true,
          nameBn: true,
          guardian: {
            select: {
              id: true,
              name: true,
              phone: true,
              role: true,
            },
          },
        },
      })
    );

    if (
      !student ||
      !student.guardian ||
      student.guardian.role !== "GUARDIAN" ||
      student.guardian.phone !== phone
    ) {
      await prisma.auditLog
        .create({
          data: {
            actorId: null,
            actorRole: "ANONYMOUS",
            action: "GUARDIAN_ACTIVATION_MISMATCH",
            targetType: "Student",
            targetId: rollNumber,
            ipAddress: clientIp,
            metadata: { maskedPhone: maskPhonePublic(phone) },
          },
        })
        .catch(() => {});

      return NextResponse.json(
        { error: GENERIC_ACTIVATION_ERROR },
        { status: 401 }
      );
    }

    const guardianUser = student.guardian;
    const rawOtp = generateNumericOtp();
    const codeHash = hashOtp(rawOtp);
    const expiresAt = new Date(Date.now() + OTP_TTL_SECONDS * 1000);

    const createdOtp = await withDbRetry(() =>
      prisma.$transaction(async (tx) => {
        await tx.otpCode.updateMany({
          where: { userId: guardianUser.id, used: false },
          data: { used: true },
        });

        const otpRow = await tx.otpCode.create({
          data: {
            userId: guardianUser.id,
            codeHash,
            expiresAt,
            used: false,
          },
          select: { id: true },
        });

        await tx.smsLog.create({
          data: {
            phone: guardianUser.phone,
            category: "GUARDIAN_ACTIVATION_OTP",
            message: `জামিয়া মাদ্রাসা অভিভাবক অ্যাকাউন্ট সক্রিয়করণ ওটিপি: ${rawOtp} (রোল: ${student.rollNumber})। মেয়াদ ৫ মিনিট।`,
            status: "DELIVERED",
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: guardianUser.id,
            actorRole: "GUARDIAN",
            action: "GUARDIAN_ACTIVATION_OTP_SENT",
            targetType: "OtpCode",
            targetId: otpRow.id,
            ipAddress: clientIp,
            metadata: { studentId: student.id, rollNumber: student.rollNumber },
          },
        });

        return otpRow;
      })
    );

    const activationToken = await signActivationToken({
      otpId: createdOtp.id,
      userId: guardianUser.id,
      studentId: student.id,
      rollNumber: student.rollNumber,
    });

    const sandboxOtpHint = getSandboxOtpHint(rawOtp);

    return NextResponse.json(
      {
        ok: true,
        activationToken,
        studentNameBn: student.nameBn,
        rollNumber: student.rollNumber,
        maskedPhone: maskPhonePublic(guardianUser.phone),
        resendAfterSec: OTP_RESEND_COOLDOWN_SECONDS,
        ...(sandboxOtpHint ? { sandboxOtpHint } : {}),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(
      "Guardian activation request error:",
      formatSafeDbErrorLog(error)
    );
    return NextResponse.json(
      { error: "অ্যাক্টিভেশন ওটিপি পাঠাতে সাময়িক সমস্যা হয়েছে।" },
      { status: 503 }
    );
  }
}
