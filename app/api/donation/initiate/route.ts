import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { generateVerificationHash } from "@/lib/crypto";
import { isLiveGatewayConfigured } from "@/lib/payments/adapter";
import {
  assertAllowedFields,
  parseSafeJsonBody,
  verifySameOrigin,
} from "@/lib/security/request-guard";
import {
  normalizeBdPhone,
  normalizeDigits,
} from "@/lib/validation/admission";
import {
  type DonationFormInput,
  validateDonationInput,
} from "@/lib/validation/donation";

async function generateNextReceiptNo(attemptOffset: number): Promise<string> {
  const latest = await prisma.donation.findFirst({
    where: { receiptNo: { startsWith: "JM-DON-1448-" } },
    orderBy: { receiptNo: "desc" },
    select: { receiptNo: true },
  });

  let baseNumber = 421;
  if (latest?.receiptNo) {
    const suffix = Number(latest.receiptNo.replace("JM-DON-1448-", ""));
    if (!Number.isNaN(suffix) && suffix >= 421) {
      baseNumber = suffix;
    }
  }

  const nextNum = baseNumber + 1 + attemptOffset;
  return `JM-DON-1448-${String(nextNum).padStart(4, "0")}`;
}

export async function POST(request: NextRequest) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  const bodyCheck = await parseSafeJsonBody(request);
  if (!bodyCheck.ok) return bodyCheck.response;

  const fieldsCheck = assertAllowedFields(bodyCheck.data, [
    "fundType",
    "amountBdt",
    "donorName",
    "donorPhone",
    "donorEmail",
    "channel",
    "smsReceiptSent",
  ]);
  if (!fieldsCheck.ok) return fieldsCheck.response;

  const body = bodyCheck.data as Partial<DonationFormInput>;

  if (
    typeof body.amountBdt !== "number" &&
    typeof body.amountBdt !== "string"
  ) {
    return NextResponse.json(
      { error: "সঠিক অনুদানের পরিমাণ (টাকায়) লিখুন।" },
      { status: 400 }
    );
  }

  const parsedAmount = Number(body.amountBdt);
  if (!Number.isInteger(parsedAmount) || parsedAmount <= 0) {
    return NextResponse.json(
      { error: "অনুদানের পরিমাণ অবশ্যই একটি পূর্ণ ধনাত্মক সংখ্যা হতে হবে।" },
      { status: 400 }
    );
  }

  const normalizedInput: Partial<DonationFormInput> = {
    fundType: body.fundType,
    amountBdt: Number(body.amountBdt),
    donorName: body.donorName,
    donorPhone: body.donorPhone,
    donorEmail: body.donorEmail,
    channel: body.channel,
    smsReceiptSent: Boolean(body.smsReceiptSent ?? true),
  };

  const fieldErrors = validateDonationInput(normalizedInput);
  if (Object.keys(fieldErrors).length > 0) {
    return NextResponse.json(
      {
        error: "অনুগ্রহ করে অনুদানের সকল তথ্য সঠিকভাবে পূরণ করুন।",
        fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const donorPhone = normalizeBdPhone(
      normalizeDigits(normalizedInput.donorPhone!)
    );

    let created: {
      id: string;
      receiptNo: string;
      amountBdt: number;
      fundType: string;
      channel: string;
      verificationHash: string;
      status: string;
    } | null = null;

    for (let attempt = 0; attempt < 5; attempt++) {
      const receiptNo = await generateNextReceiptNo(attempt);
      const verificationHash = generateVerificationHash(
        `${receiptNo}|${normalizedInput.fundType}|${normalizedInput.amountBdt}`
      );

      try {
        created = await prisma.donation.create({
          data: {
            receiptNo,
            fundType: normalizedInput.fundType!,
            amountBdt: normalizedInput.amountBdt!,
            donorName: normalizedInput.donorName!.trim(),
            donorPhone,
            donorEmail: normalizedInput.donorEmail?.trim() || null,
            channel: normalizedInput.channel!,
            status: "INITIATED",
            smsReceiptSent: normalizedInput.smsReceiptSent ?? true,
            verificationHash,
          },
          select: {
            id: true,
            receiptNo: true,
            amountBdt: true,
            fundType: true,
            channel: true,
            verificationHash: true,
            status: true,
          },
        });
        break;
      } catch (err: unknown) {
        const prismaErr = err as { code?: string };
        if (prismaErr?.code === "P2002" && attempt < 4) {
          continue;
        }
        throw err;
      }
    }

    if (!created) {
      return NextResponse.json(
        { error: "রসিদ নম্বর তৈরিতে সমস্যা হয়েছে। আবার চেষ্টা করুন।" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        receiptNo: created.receiptNo,
        amountBdt: created.amountBdt,
        fundType: created.fundType,
        channel: created.channel,
        verificationHash: created.verificationHash,
        status: created.status,
        gatewayMode: isLiveGatewayConfigured() ? "LIVE" : "SANDBOX",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Donation initiate error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      {
        error:
          "ডাটাবেস সংযোগে সাময়িক সমস্যা হচ্ছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।",
      },
      { status: 503 }
    );
  }
}
