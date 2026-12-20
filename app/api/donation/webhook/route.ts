import { NextRequest, NextResponse } from "next/server";
import { processSignedWebhook } from "@/lib/payments/webhook-processor";

const MAX_WEBHOOK_BYTES = 64 * 1024;

/**
 * Signed external payment gateway webhook callback (CSRF exempt by design, authenticated via HMAC-SHA256).
 */
export async function POST(request: NextRequest) {
  const declaredLen = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLen) && declaredLen > MAX_WEBHOOK_BYTES) {
    return NextResponse.json(
      { error: "Webhook payload exceeds permitted ceiling" },
      { status: 413 }
    );
  }

  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, "utf8") > MAX_WEBHOOK_BYTES) {
    return NextResponse.json(
      { error: "Webhook payload exceeds permitted ceiling" },
      { status: 413 }
    );
  }

  const signatureHeader =
    request.headers.get("x-jamia-signature") ??
    request.headers.get("x-webhook-signature");

  const result = await processSignedWebhook(rawBody, signatureHeader);
  return NextResponse.json(result.body, { status: result.httpStatus });
}
