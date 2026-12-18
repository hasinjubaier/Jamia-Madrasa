import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  generateChannelTrxId,
  isLiveGatewayConfigured,
  signWebhookRawBody,
  type WebhookPayload,
} from "@/lib/payments/adapter";
import { processSignedWebhook } from "@/lib/payments/webhook-processor";
import type { OnlinePaymentChannel } from "@/lib/validation/donation";

export async function POST(request: NextRequest) {
  if (isLiveGatewayConfigured() && process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Sandbox payment simulator is disabled in live mode" },
      { status: 403 }
    );
  }

  let body: { receiptNo?: string; outcome?: "SUCCESS" | "FAILED" };
  try {
    body = (await request.json()) as {
      receiptNo?: string;
      outcome?: "SUCCESS" | "FAILED";
    };
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (!body.receiptNo?.trim()) {
    return NextResponse.json(
      { error: "receiptNo is required" },
      { status: 400 }
    );
  }

  const outcome = body.outcome === "FAILED" ? "FAILED" : "SUCCESS";

  const donation = await prisma.donation.findUnique({
    where: { receiptNo: body.receiptNo.trim() },
    select: {
      receiptNo: true,
      amountBdt: true,
      channel: true,
      gatewayTrxId: true,
      status: true,
    },
  });

  if (!donation) {
    return NextResponse.json(
      { error: "Initiated donation not found" },
      { status: 404 }
    );
  }

  const channel = donation.channel as OnlinePaymentChannel;
  const gatewayTrxId =
    donation.gatewayTrxId ?? generateChannelTrxId(channel);

  const webhookBody: WebhookPayload = {
    receiptNo: donation.receiptNo,
    gatewayTrxId,
    amountBdt: donation.amountBdt,
    channel,
    status: outcome,
    timestamp: new Date().toISOString(),
  };

  const rawBody = JSON.stringify(webhookBody);
  const signature = signWebhookRawBody(rawBody);

  const result = await processSignedWebhook(rawBody, signature);
  return NextResponse.json(result.body, { status: result.httpStatus });
}
