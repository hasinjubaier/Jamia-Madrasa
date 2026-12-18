import prisma from "@/lib/prisma";
import { safeRevalidateTag } from "@/lib/cache/public-queries";
import {
  verifyWebhookSignature,
  type WebhookPayload,
} from "@/lib/payments/adapter";
import { getFundMeta } from "@/lib/validation/donation";

export interface WebhookProcessResult {
  httpStatus: number;
  body: Record<string, unknown>;
}

/**
 * Shared server-side webhook processor used by `/api/donation/webhook`
 * and `/api/donation/sandbox-complete`. Enforces:
 * 1. Constant-time HMAC-SHA256 signature verification
 * 2. Exact amount & channel tamper check against initiated Neon row
 * 3. Strict idempotency (replays never duplicate SmsLog entries)
 */
export async function processSignedWebhook(
  rawBody: string,
  signatureHeader: string | null
): Promise<WebhookProcessResult> {
  if (!verifyWebhookSignature(rawBody, signatureHeader)) {
    return {
      httpStatus: 401,
      body: { error: "Unauthorized: Missing or invalid webhook signature" },
    };
  }

  let payload: Partial<WebhookPayload>;
  try {
    payload = JSON.parse(rawBody) as Partial<WebhookPayload>;
  } catch {
    return {
      httpStatus: 400,
      body: { error: "Invalid JSON webhook body" },
    };
  }

  if (
    !payload.receiptNo ||
    !payload.gatewayTrxId ||
    typeof payload.amountBdt !== "number" ||
    !payload.status
  ) {
    return {
      httpStatus: 400,
      body: { error: "Missing required webhook fields" },
    };
  }

  const existing = await prisma.donation.findUnique({
    where: { receiptNo: payload.receiptNo },
  });

  if (!existing) {
    return {
      httpStatus: 404,
      body: { error: "Donation receipt not found" },
    };
  }

  // Tamper resistance check: amount and channel must match initiated record
  if (
    payload.amountBdt !== existing.amountBdt ||
    (payload.channel && payload.channel !== existing.channel)
  ) {
    return {
      httpStatus: 400,
      body: {
        error: "Tamper check failed: Amount or channel mismatch",
      },
    };
  }

  // Strict idempotency check
  if (
    existing.status === "AUTO_VERIFIED" &&
    existing.gatewayTrxId === payload.gatewayTrxId
  ) {
    return {
      httpStatus: 200,
      body: {
        status: "AUTO_VERIFIED",
        idempotent: true,
        receiptNo: existing.receiptNo,
        gatewayTrxId: existing.gatewayTrxId,
        verificationHash: existing.verificationHash,
      },
    };
  }

  if (payload.status === "FAILED") {
    const failed = await prisma.donation.update({
      where: { id: existing.id },
      data: {
        status: "FAILED",
        gatewayTrxId: payload.gatewayTrxId,
        webhookPayload: payload as object,
      },
    });
    return {
      httpStatus: 200,
      body: {
        status: failed.status,
        receiptNo: failed.receiptNo,
        gatewayTrxId: failed.gatewayTrxId,
      },
    };
  }

  if (payload.status !== "SUCCESS") {
    return {
      httpStatus: 400,
      body: { error: "Unsupported webhook payment status" },
    };
  }

  // Transition INITIATED -> AUTO_VERIFIED inside a safe transaction
  const updated = await prisma.$transaction(async (tx) => {
    const fresh = await tx.donation.findUnique({
      where: { id: existing.id },
    });

    if (
      fresh &&
      fresh.status === "AUTO_VERIFIED" &&
      fresh.gatewayTrxId === payload.gatewayTrxId
    ) {
      return { donation: fresh, alreadyVerified: true };
    }

    const verified = await tx.donation.update({
      where: { id: existing.id },
      data: {
        status: "AUTO_VERIFIED",
        gatewayTrxId: payload.gatewayTrxId,
        webhookPayload: payload as object,
      },
    });

    if (verified.smsReceiptSent) {
      const fundMeta = getFundMeta(verified.fundType);
      await tx.smsLog.create({
        data: {
          phone: verified.donorPhone,
          category: "DONATION_RECEIPT",
          message: `জাযাকাল্লাহু খাইরান। জামিয়া মাদ্রাসার ${fundMeta.titleBn} খাতে আপনার ৳${verified.amountBdt} অনুদান গৃহীত হয়েছে। রসিদ: ${verified.receiptNo}, TrxID: ${verified.gatewayTrxId}।`,
          status: "DELIVERED",
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: null,
        actorRole: "PAYMENT_WEBHOOK",
        action: "DONATION_AUTO_VERIFIED",
        targetType: "Donation",
        targetId: verified.id,
        metadata: {
          receiptNo: verified.receiptNo,
          gatewayTrxId: verified.gatewayTrxId,
          fundType: verified.fundType,
          amountBdt: verified.amountBdt,
          channel: verified.channel,
        },
      },
    });

    return { donation: verified, alreadyVerified: false };
  });

  if (!updated.alreadyVerified) {
    safeRevalidateTag("donation-summary");
  }

  return {
    httpStatus: 200,
    body: {
      status: updated.donation.status,
      idempotent: updated.alreadyVerified,
      receiptNo: updated.donation.receiptNo,
      gatewayTrxId: updated.donation.gatewayTrxId,
      verificationHash: updated.donation.verificationHash,
    },
  };
}
