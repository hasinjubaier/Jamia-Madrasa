import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  getPortalPathForRole,
  getRolePolicyMeta,
  isRoleAuthorizedForPath,
  type PortalPathPrefix,
} from "@/lib/auth/rbac-rules";
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth/session-edge";
import type { SessionUserDto } from "@/lib/auth/serializer";

export * from "@/lib/auth/rbac-rules";

/**
 * Server-side session reader using Next.js async `cookies()` + Web Crypto verification.
 * Returns null if unauthenticated, tampered, or expired.
 */
export async function getServerSession(): Promise<SessionUserDto | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const payload = await verifySessionToken(rawToken);
  if (!payload) return null;

  const meta = getRolePolicyMeta(payload.role);
  if (!meta) return null;

  return {
    id: payload.userId,
    nameBn: payload.nameBn,
    nameEn: payload.nameBn,
    role: meta.role,
    roleLabelBn: meta.roleLabelBn,
    roleLabelEn: meta.roleLabelEn,
    maskedPhone: payload.maskedPhone,
    portalPath: meta.portalPath,
  };
}

/**
 * Server Component RBAC guard enforcing defense-in-depth independently of middleware.
 * Redirects unauthenticated visitors to `/login?next=...` and cross-role users strictly
 * to their own authorized portal dashboard.
 */
export async function requirePortalRole(
  portalPrefix: PortalPathPrefix
): Promise<SessionUserDto> {
  const session = await getServerSession();
  if (!session) {
    redirect(`/login?next=${encodeURIComponent(portalPrefix)}`);
  }

  if (!isRoleAuthorizedForPath(session.role, portalPrefix)) {
    const ownPortal = getPortalPathForRole(session.role) ?? "/login";
    redirect(ownPortal);
  }

  return session;
}
