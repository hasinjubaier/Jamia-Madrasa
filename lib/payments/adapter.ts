import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { OnlinePaymentChannel } from "@/lib/validation/donation";

export interface WebhookPayload {
  receiptNo: string;
  gatewayTrxId: string;
  amountBdt: number;
  channel: OnlinePaymentChannel;
  status: "SUCCESS" | "FAILED";
  timestamp: string;
}

function getWebhookSecret(): string {
  return (
    process.env.PAYMENT_WEBHOOK_SECRET?.trim() ||
    process.env.AUTH_SECRET?.trim() ||
    "jamia-madrasa-dev-webhook-secret-v1"
  );
}

/**
 * Checks whether live production merchant gateway keys are configured.
 */
export function isLiveGatewayConfigured(): boolean {
  return Boolean(
    process.env.BKASH_APP_KEY ||
      process.env.NAGAD_MERCHANT_ID ||
      process.env.SSLCOMMERZ_STORE_ID
  );
}

/**
 * Computes deterministic HMAC-SHA256 hex digest over the raw JSON body string.
 */
export function signWebhookRawBody(rawBody: string): string {
  return createHmac("sha256", getWebhookSecret())
    .update(rawBody, "utf8")
    .digest("hex");
}

/**
 * Constant-time verification of the incoming HMAC-SHA256 webhook signature.
 */
export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  if (!signatureHeader || !rawBody) return false;
  const cleaned = signatureHeader.replace(/^sha256=/i, "").trim();
  if (!/^[0-9a-fA-F]{64}$/.test(cleaned)) return false;

  const expectedHex = signWebhookRawBody(rawBody);
  const expectedBuf = Buffer.from(expectedHex, "hex");
  const receivedBuf = Buffer.from(cleaned, "hex");

  if (expectedBuf.length !== receivedBuf.length) return false;
  return timingSafeEqual(expectedBuf, receivedBuf);
}

/**
 * Generates a realistic gateway transaction reference prefix per channel.
 * Never touches or stores raw card/PIN/CVV data.
 */
export function generateChannelTrxId(channel: OnlinePaymentChannel): string {
  const prefixMap: Record<OnlinePaymentChannel, string> = {
    BKASH: "BKX",
    NAGAD: "NGD",
    ROCKET: "RKT",
    SSLCOMMERZ_CARD: "SSL",
  };
  const suffix = randomBytes(4).toString("hex").toUpperCase();
  return `${prefixMap[channel]}${suffix}`;
}
