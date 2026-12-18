import { NextRequest, NextResponse } from "next/server";
import { processSignedWebhook } from "@/lib/payments/webhook-processor";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signatureHeader =
    request.headers.get("x-jamia-signature") ??
    request.headers.get("x-webhook-signature");

  const result = await processSignedWebhook(rawBody, signatureHeader);
  return NextResponse.json(result.body, { status: result.httpStatus });
}
