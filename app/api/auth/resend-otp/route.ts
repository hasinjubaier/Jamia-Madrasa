import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog, withDbRetry } from "@/lib/prisma";
import {
  canResendOtp,
  generateNumericOtp,
  getSandboxOtpHint,
  hashOtp,
  OTP_RESEND_COOLDOWN_SECONDS,
  OTP_TTL_SECONDS,
} from "@/lib/auth/otp";
import { checkPersistentOtpGuard } from "@/lib/auth/rate-limit";
import { signChallengeToken, verifyChallengeToken } from "@/lib/auth/session-edge";
import {
  assertAllowedFields,
  getSafeClientIp,
  parseSafeJsonBody,
  verifySameOrigin,
} from "@/lib/security/request-guard";
import { maskPhonePublic } from "@/lib/validation/donation";

export async function POST(request: NextRequest) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  const bodyCheck = await parseSafeJsonBody(request);
  if (!bodyCheck.ok) return bodyCheck.response;

  const fieldsCheck = assertAllowedFields(bodyCheck.data, ["challengeToken"]);
  if (!fieldsCheck.ok) return fieldsCheck.response;

  const rawChallenge =
    typeof bodyCheck.data.challengeToken === "string"
      ? bodyCheck.data.challengeToken
      : "";

  if (!rawChallenge || rawChallenge.length > 2048) {
    return NextResponse.json(
      { error: "সেশন মেয়াদোত্তীর্ণ হয়েছে। পুনরায় পাসওয়ার্ড দিয়ে লগইন করুন।" },
      { status: 401 }
    );
  }

  const clientIp = getSafeClientIp(request);
  const guard = await checkPersistentOtpGuard({
    kind: "OTP_RESEND",
    clientIp,
  });
  if (!guard.allowed) {
    return NextResponse.json(
      { error: "অতিরিক্ত ওটিপি অনুরোধ। কিছুক্ষণ পর আবার চেষ্টা করুন।" },
      {
        status: 429,
        headers: { "Retry-After": String(guard.retryAfterSeconds) },
      }
    );
  }

  const challenge = await verifyChallengeToken(rawChallenge);
  if (!challenge) {
    return NextResponse.json(
      { error: "সেশন মেয়াদোত্তীর্ণ হয়েছে। পুনরায় পাসওয়ার্ড দিয়ে লগইন করুন।" },
      { status: 401 }
    );
  }

  try {
    const [latestOtp, user] = await withDbRetry(() =>
      Promise.all([
        prisma.otpCode.findFirst({
          where: { userId: challenge.userId },
          orderBy: { createdAt: "desc" },
          select: { id: true, createdAt: true },
        }),
        prisma.user.findUnique({
          where: { id: challenge.userId },
          select: { id: true, phone: true, role: true, isActive: true },
        }),
      ])
    );

    if (!user || !user.isActive) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (latestOtp) {
      const cooldown = canResendOtp(latestOtp.createdAt);
      if (!cooldown.allowed) {
        return NextResponse.json(
          {
            error: `অনুগ্রহ করে ${cooldown.waitSeconds} সেকেন্ড পর পুনরায় ওটিপি অনুরোধ করুন।`,
            retryAfterSec: cooldown.waitSeconds,
          },
          {
            status: 429,
            headers: { "Retry-After": String(cooldown.waitSeconds) },
          }
        );
      }
    }

    const rawOtp = generateNumericOtp();
    const codeHash = hashOtp(rawOtp);
    const expiresAt = new Date(Date.now() + OTP_TTL_SECONDS * 1000);

    const createdOtp = await withDbRetry(() =>
      prisma.$transaction(async (tx) => {
        await tx.otpCode.updateMany({
          where: { userId: user.id, used: false },
          data: { used: true },
        });

        const otpRow = await tx.otpCode.create({
          data: {
            userId: user.id,
            codeHash,
            expiresAt,
            used: false,
          },
          select: { id: true },
        });

        await tx.smsLog.create({
          data: {
            phone: user.phone,
            category: "LOGIN_OTP",
            message: `জামিয়া মাদ্রাসা নতুন ওটিপি কোড: ${rawOtp} (মেয়াদ ৫ মিনিট)।`,
            status: "DELIVERED",
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: user.id,
            actorRole: user.role,
            action: "LOGIN_OTP_RESENT",
            targetType: "OtpCode",
            targetId: otpRow.id,
            ipAddress: clientIp,
            metadata: { roleTab: challenge.tab },
          },
        });

        return otpRow;
      })
    );

    const nextChallengeToken = await signChallengeToken({
      otpId: createdOtp.id,
      userId: user.id,
      role: user.role,
      tab: challenge.tab,
    });

    const sandboxOtpHint = getSandboxOtpHint(rawOtp);

    return NextResponse.json(
      {
        ok: true,
        challengeToken: nextChallengeToken,
        resendAfterSec: OTP_RESEND_COOLDOWN_SECONDS,
        maskedPhone: maskPhonePublic(user.phone),
        ...(sandboxOtpHint ? { sandboxOtpHint } : {}),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Resend OTP error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "নতুন ওটিপি পাঠাতে সাময়িক সমস্যা হচ্ছে।" },
      { status: 503 }
    );
  }
}
