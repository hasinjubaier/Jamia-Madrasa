import { getRolePolicyMeta } from "@/lib/auth/rbac-rules";
import { maskPhonePublic } from "@/lib/validation/donation";

export interface SessionUserDto {
  id: string;
  nameBn: string;
  nameEn: string;
  role: string;
  roleLabelBn: string;
  roleLabelEn: string;
  maskedPhone: string;
  portalPath: string;
}

export interface RawAuthUserRecord {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  staffId?: string | null;
  role: string;
  passwordHash?: string;
}

/**
 * Strict Zero-Secret DTO serializer for authenticated sessions.
 * NEVER exposes passwordHash, raw phone, email, or internal OTP digests.
 */
export function serializeSessionUser(user: RawAuthUserRecord): SessionUserDto {
  const meta = getRolePolicyMeta(user.role);
  const portalPath = meta?.portalPath ?? "/portal/guardian";

  return {
    id: String(user.id),
    nameBn: String(user.name),
    nameEn: String(user.name),
    role: meta?.role ?? String(user.role),
    roleLabelBn: meta?.roleLabelBn ?? String(user.role),
    roleLabelEn: meta?.roleLabelEn ?? String(user.role),
    maskedPhone: maskPhonePublic(user.phone),
    portalPath,
  };
}
