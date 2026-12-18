import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

const AES_ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;

/**
 * Derives a 32-byte AES-256 key safely from `PII_ENCRYPTION_KEY`
 * (accepts 64-char hex, 32-char UTF-8, base64, or any passphrase without throwing).
 */
function resolveEncryptionKey(): Buffer {
  const raw =
    process.env.PII_ENCRYPTION_KEY?.trim() ||
    process.env.AUTH_SECRET?.trim() ||
    "jamia-madrasa-fallback-dev-key-32b";

  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }

  return createHash("sha256").update(raw, "utf8").digest();
}

/**
 * Encrypts sensitive minor PII (Birth Registration / NID) using AES-256-GCM.
 * Output format: `v1:<iv_b64>:<authTag_b64>:<ciphertext_b64>`
 */
export function encryptPii(plaintext: string): string {
  const key = resolveEncryptionKey();
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(AES_ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `v1:${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

/**
 * Decrypts AES-256-GCM encrypted minor PII for authorized staff workflows.
 */
export function decryptPii(payload: string): string {
  const parts = payload.split(":");
  if (parts.length !== 4 || parts[0] !== "v1") {
    throw new Error("Invalid encrypted PII payload format");
  }

  const [, ivB64, tagB64, dataB64] = parts;
  const key = resolveEncryptionKey();
  const iv = Buffer.from(ivB64, "base64");
  const authTag = Buffer.from(tagB64, "base64");
  const ciphertext = Buffer.from(dataB64, "base64");

  const decipher = createDecipheriv(AES_ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

/**
 * Generates a collision-resistant cryptographic verification hash for QR codes.
 */
export function generateVerificationHash(seedInput: string): string {
  const salt = randomBytes(16).toString("hex");
  return createHash("sha256")
    .update(`${seedInput}|${salt}|${Date.now()}`)
    .digest("hex")
    .slice(0, 32);
}

/**
 * Formats a compact verification code shown alongside the Admit Card QR seal.
 */
export function formatVerificationCode(verificationHash: string): string {
  const clean = verificationHash.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const p1 = clean.slice(0, 4) || "7A9D";
  const p2 = clean.slice(4, 8) || "E2F4";
  return `${p1}-${p2}-JM1448`;
}
