import type { LoginTabKey } from "@/lib/validation/auth";

export const ALL_SCHEMA_ROLES = [
  "MUHTAMIM",
  "NAZIM_E_TALIMAT",
  "CHIEF_MUFTI",
  "MUFTI_SANI",
  "ACCOUNTANT",
  "HIFZ_USTAD",
  "GUARDIAN",
] as const;

export type SchemaRole = (typeof ALL_SCHEMA_ROLES)[number];

export const PROTECTED_PORTAL_PREFIXES = [
  "/portal/guardian",
  "/portal/ustad",
  "/portal/mufti",
  "/portal/admin",
] as const;

export type PortalPathPrefix = (typeof PROTECTED_PORTAL_PREFIXES)[number];

export interface RolePolicyMeta {
  role: SchemaRole;
  tab: LoginTabKey;
  portalPath: PortalPathPrefix;
  roleLabelBn: string;
  roleLabelEn: string;
}

const ROLE_POLICY_MAP: Record<SchemaRole, RolePolicyMeta> = {
  GUARDIAN: {
    role: "GUARDIAN",
    tab: "GUARDIAN",
    portalPath: "/portal/guardian",
    roleLabelBn: "অভিভাবক",
    roleLabelEn: "Guardian",
  },
  HIFZ_USTAD: {
    role: "HIFZ_USTAD",
    tab: "USTAD",
    portalPath: "/portal/ustad",
    roleLabelBn: "উস্তাদ",
    roleLabelEn: "Hifz Ustad",
  },
  MUFTI_SANI: {
    role: "MUFTI_SANI",
    tab: "MUFTI",
    portalPath: "/portal/mufti",
    roleLabelBn: "মুফতি সানী",
    roleLabelEn: "Mufti Sani",
  },
  CHIEF_MUFTI: {
    role: "CHIEF_MUFTI",
    tab: "MUFTI",
    portalPath: "/portal/mufti",
    roleLabelBn: "প্রধান মুফতি",
    roleLabelEn: "Chief Mufti",
  },
  MUHTAMIM: {
    role: "MUHTAMIM",
    tab: "ADMIN",
    portalPath: "/portal/admin",
    roleLabelBn: "মুহতামিম (অ্যাডমিন)",
    roleLabelEn: "Muhtamim (Admin)",
  },
  NAZIM_E_TALIMAT: {
    role: "NAZIM_E_TALIMAT",
    tab: "ADMIN",
    portalPath: "/portal/admin",
    roleLabelBn: "নাযেমে তালীমাত",
    roleLabelEn: "Nazim-e-Talimat",
  },
  ACCOUNTANT: {
    role: "ACCOUNTANT",
    tab: "ADMIN",
    portalPath: "/portal/admin",
    roleLabelBn: "হিসাবরক্ষক",
    roleLabelEn: "Accountant",
  },
};

export function getRolePolicyMeta(role: string | null | undefined): RolePolicyMeta | null {
  if (!role) return null;
  const upper = role.trim().toUpperCase() as SchemaRole;
  return ROLE_POLICY_MAP[upper] ?? null;
}

export function getPortalPathForRole(role: string | null | undefined): PortalPathPrefix | null {
  return getRolePolicyMeta(role)?.portalPath ?? null;
}

export function isRoleAllowedForTab(role: string | null | undefined, tab: LoginTabKey): boolean {
  const meta = getRolePolicyMeta(role);
  if (!meta) return false;
  return meta.tab === tab;
}

export const MUFTI_WORKBENCH_ROLES: readonly SchemaRole[] = [
  "MUFTI_SANI",
  "CHIEF_MUFTI",
] as const;

export const TOP_ADMIN_ROLES: readonly SchemaRole[] = [
  "MUHTAMIM",
  "NAZIM_E_TALIMAT",
] as const;

export const FINANCE_ADMIN_ROLES: readonly SchemaRole[] = [
  "MUHTAMIM",
  "NAZIM_E_TALIMAT",
  "ACCOUNTANT",
] as const;

export const SECURITY_AUDIT_ROLES: readonly SchemaRole[] = [
  "MUHTAMIM",
  "NAZIM_E_TALIMAT",
  "CHIEF_MUFTI",
] as const;

/**
 * Enforces strict portal isolation: base `/portal/*` prefixes map 1-to-1 to their
 * role group, while specialized sub-routes enforce granular Finance, Provisioning & Security oversight.
 */
export function isRoleAuthorizedForPath(
  role: string | null | undefined,
  pathname: string
): boolean {
  const meta = getRolePolicyMeta(role);
  if (!meta) return false;

  const normalizedPath = pathname.split("?")[0] || "/";

  if (normalizedPath === "/portal" || normalizedPath === "/portal/") {
    return true;
  }

  if (
    normalizedPath === "/portal/admin/users" ||
    normalizedPath.startsWith("/portal/admin/users/") ||
    normalizedPath === "/portal/admin/admissions" ||
    normalizedPath.startsWith("/portal/admin/admissions/")
  ) {
    return (TOP_ADMIN_ROLES as readonly string[]).includes(meta.role);
  }

  if (
    normalizedPath === "/portal/admin/accounts" ||
    normalizedPath.startsWith("/portal/admin/accounts/")
  ) {
    return (FINANCE_ADMIN_ROLES as readonly string[]).includes(meta.role);
  }

  if (
    normalizedPath === "/portal/admin/security" ||
    normalizedPath.startsWith("/portal/admin/security/")
  ) {
    return (SECURITY_AUDIT_ROLES as readonly string[]).includes(meta.role);
  }

  const allowedPrefix = meta.portalPath;
  return (
    normalizedPath === allowedPrefix ||
    normalizedPath.startsWith(`${allowedPrefix}/`)
  );
}

export function resolveSafeNextRedirect(
  requestedNext: string | null | undefined,
  role: string
): PortalPathPrefix | string {
  const defaultPortal = getPortalPathForRole(role) ?? "/";
  if (!requestedNext || typeof requestedNext !== "string") {
    return defaultPortal;
  }
  const clean = requestedNext.trim();
  if (!clean.startsWith("/portal") || clean.startsWith("//")) {
    return defaultPortal;
  }
  return isRoleAuthorizedForPath(role, clean) ? clean : defaultPortal;
}
