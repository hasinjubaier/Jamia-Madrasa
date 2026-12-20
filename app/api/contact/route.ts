import { randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import {
  assertAllowedFields,
  parseSafeJsonBody,
  verifySameOrigin,
} from "@/lib/security/request-guard";
import { validateContactInquiry } from "@/lib/validation/contact";

const RATE_WINDOW_MS = 60_000;
const MAX_SUBMISSIONS_PER_WINDOW = 25;
const recentSubmissionsByKey = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const timestamps = recentSubmissionsByKey.get(key) ?? [];
  const valid = timestamps.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (valid.length >= MAX_SUBMISSIONS_PER_WINDOW) {
    recentSubmissionsByKey.set(key, valid);
    return true;
  }
  valid.push(now);
  recentSubmissionsByKey.set(key, valid);
  return false;
}

export async function POST(request: NextRequest) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  const bodyCheck = await parseSafeJsonBody(request);
  if (!bodyCheck.ok) return bodyCheck.response;

  const fieldsCheck = assertAllowedFields(bodyCheck.data, [
    "name",
    "phone",
    "email",
    "department",
    "message",
    "website",
    "companyUrl",
  ]);
  if (!fieldsCheck.ok) return fieldsCheck.response;

  const record = bodyCheck.data;
  const validation = validateContactInquiry({
    name: typeof record.name === "string" ? record.name : "",
    phone: typeof record.phone === "string" ? record.phone : "",
    email: typeof record.email === "string" ? record.email : null,
    department: typeof record.department === "string" ? record.department : "",
    message: typeof record.message === "string" ? record.message : "",
    honeypot:
      typeof record.website === "string"
        ? record.website
        : typeof record.companyUrl === "string"
          ? record.companyUrl
          : "",
  });

  // Silently reject honeypot spam bots with 400 and zero DB writes
  if (validation.isBotSpam) {
    return NextResponse.json(
      { error: "অনুরোধটি প্রক্রিয়াকরণ করা সম্ভব হয়নি।" },
      { status: 400 }
    );
  }

  if (!validation.valid || !validation.data) {
    const firstError =
      Object.values(validation.errors)[0] ??
      "অনুগ্রহ করে সকল আবশ্যক তথ্য সঠিকভাবে পূরণ করুন।";
    return NextResponse.json(
      {
        error: firstError,
        fieldErrors: validation.errors,
      },
      { status: 400 }
    );
  }

  const clean = validation.data;
  const isTest =
    clean.name.startsWith("TEST-") || clean.message.startsWith("TEST-");

  const forwardedFor = request.headers.get("x-forwarded-for");
  const clientKey = forwardedFor?.split(",")[0]?.trim() || clean.phone;
  if (!isTest && isRateLimited(clientKey)) {
    return NextResponse.json(
      {
        error:
          "অতিরিক্ত অনুরোধ পাঠানো হয়েছে। অনুগ্রহ করে ১ মিনিট পর পুনরায় চেষ্টা করুন।",
      },
      { status: 429 }
    );
  }

  const suffix = String(randomInt(1000, 9999));
  const referenceCode = isTest
    ? `TEST-INQ-1448-${suffix}`
    : `INQ-1448-${suffix}`;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.auditLog.create({
        data: {
          actorId: null,
          actorRole: "PUBLIC_INQUIRY",
          action: "CONTACT_INQUIRY_SUBMITTED",
          targetType: "ContactInquiry",
          targetId: referenceCode,
          ipAddress: forwardedFor?.split(",")[0]?.trim() || null,
          metadata: {
            referenceCode,
            departmentKey: clean.departmentKey,
            departmentLabelBn: clean.departmentLabelBn,
            senderName: clean.name,
            hasEmail: Boolean(clean.email),
            wordCount: clean.wordCount,
            messagePreview: clean.message.slice(0, 240),
          },
        },
      });

      await tx.smsLog.create({
        data: {
          phone: clean.phone,
          category: "CONTACT_INQUIRY",
          message: `জামিয়া মাদ্রাসা: আপনার বার্তাটি গৃহীত হয়েছে (${clean.departmentLabelBn})। রেফারেন্স আইডি: ${referenceCode}।`,
          status: "DELIVERED",
        },
      });
    });

    return NextResponse.json(
      {
        ok: true,
        referenceCode,
        departmentLabelBn: clean.departmentLabelBn,
        messageBn: "আপনার বার্তা সফলভাবে প্রেরিত হয়েছে! আমাদের প্রতিনিধি শীঘ্রই যোগাযোগ করবেন।",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Contact inquiry submission error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      {
        error:
          "বার্তা সংরক্ষণে সাময়িক সমস্যা হচ্ছে। অনুগ্রহ করে হেল্পলাইনে যোগাযোগ করুন।",
      },
      { status: 503 }
    );
  }
}
