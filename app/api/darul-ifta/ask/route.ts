import { randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { getBilingualHijriDate } from "@/lib/hijri";
import { serializeForTracker } from "@/lib/darul-ifta/serializer";
import {
  assertAllowedFields,
  parseSafeJsonBody,
  verifySameOrigin,
} from "@/lib/security/request-guard";
import { validateAskFatwaInput } from "@/lib/validation/darul-ifta";

function generateTrackingCode(isTestSubmission = false): string {
  const suffix = String(randomInt(1000, 9999));
  return isTestSubmission ? `TEST-IF-1448-${suffix}` : `IF-1448-${suffix}`;
}

function generateDraftFatwaNumber(isTestSubmission = false): string {
  const suffix = `${Date.now().toString().slice(-4)}${randomInt(10, 99)}`;
  return isTestSubmission ? `TEST-FTW-${suffix}` : `INQ-1448-${suffix}`;
}

export async function POST(request: NextRequest) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  const bodyCheck = await parseSafeJsonBody(request);
  if (!bodyCheck.ok) return bodyCheck.response;

  const fieldsCheck = assertAllowedFields(bodyCheck.data, [
    "category",
    "askerName",
    "askerPhone",
    "questionTitleBn",
    "questionBodyBn",
  ]);
  if (!fieldsCheck.ok) return fieldsCheck.response;

  const record = bodyCheck.data;
  const validation = validateAskFatwaInput({
    category: typeof record.category === "string" ? record.category : "",
    askerName: typeof record.askerName === "string" ? record.askerName : null,
    askerPhone: typeof record.askerPhone === "string" ? record.askerPhone : "",
    questionTitleBn:
      typeof record.questionTitleBn === "string" ? record.questionTitleBn : "",
    questionBodyBn:
      typeof record.questionBodyBn === "string" ? record.questionBodyBn : "",
  });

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
    clean.questionTitleBn.startsWith("TEST-") ||
    clean.questionBodyBn.startsWith("TEST-");
  const hijriLabel = getBilingualHijriDate().hijriBn;

  try {
    for (let attempt = 0; attempt < 5; attempt++) {
      const trackingCode = generateTrackingCode(isTest);
      const fatwaNumber = generateDraftFatwaNumber(isTest);

      try {
        const created = await prisma.$transaction(async (tx) => {
          const fatwa = await tx.fatwa.create({
            data: {
              fatwaNumber,
              trackingCode,
              category: clean.category,
              askerName: clean.askerName,
              askerPhone: clean.askerPhone,
              questionTitleBn: clean.questionTitleBn,
              questionBodyBn: clean.questionBodyBn,
              status: "INCOMING_QUESTION",
              hijriDateLabel: hijriLabel,
            },
            select: {
              fatwaNumber: true,
              trackingCode: true,
              category: true,
              questionTitleBn: true,
              status: true,
              hijriDateLabel: true,
              createdAt: true,
            },
          });

          await tx.smsLog.create({
            data: {
              phone: clean.askerPhone,
              category: "FATWA_TRACKING",
              message: `জামিয়া মাদ্রাসা দারুল ইফতা: আপনার মাসআলাটি গৃহীত হয়েছে। ট্র্যাকিং কোড: ${trackingCode}।`,
              status: "DELIVERED",
            },
          });

          return fatwa;
        });

        const trackerDto = serializeForTracker({
          ...created,
          questionBodyBn: clean.questionBodyBn,
        });

        return NextResponse.json(
          {
            ok: true,
            trackingCode: trackerDto.trackingCode,
            category: trackerDto.category,
            stage: trackerDto.stage,
            stageLabelBn: trackerDto.stageLabelBn,
            hijriDateLabel: trackerDto.hijriDateLabel,
            smsSent: true,
          },
          { status: 201 }
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (msg.includes("Unique constraint") && attempt < 4) {
          continue;
        }
        throw err;
      }
    }

    return NextResponse.json(
      { error: "ট্র্যাকিং কোড তৈরি করতে সমস্যা হয়েছে; আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  } catch (error) {
    console.error("Darul Ifta ask submission error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      {
        error:
          "প্রশ্ন সংরক্ষণে সাময়িক সমস্যা হচ্ছে। অনুগ্রহ করে একটু পর চেষ্টা করুন।",
      },
      { status: 503 }
    );
  }
}
