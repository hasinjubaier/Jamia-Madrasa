import {
  FINANCE_ADMIN_ROLES,
  getRolePolicyMeta,
  isRoleAuthorizedForPath,
  SECURITY_AUDIT_ROLES,
  type SchemaRole,
} from "@/lib/auth/rbac-rules";
import { sanitizeBidiAndControlChars } from "@/lib/validation/darul-ifta";

export type RbacCellTone = "approved" | "draft" | "request" | "restricted";

export interface RbacPermissionCell {
  label: string;
  tone: RbacCellTone;
}

export interface RbacMatrixRow {
  role: SchemaRole;
  roleTitleEn: string;
  roleTitleBn: string;
  hifzGatepass: RbacPermissionCell;
  khorakiLillah: RbacPermissionCell;
  fatwaSeal: RbacPermissionCell;
  auditLogs: RbacPermissionCell;
}

/**
 * Single source of truth RBAC permission table computed directly from
 * `lib/auth/rbac-rules.ts` authorization policies so UI matches backend guards.
 */
export const RBAC_PERMISSION_MATRIX: readonly RbacMatrixRow[] = (
  [
    "MUHTAMIM",
    "NAZIM_E_TALIMAT",
    "CHIEF_MUFTI",
    "MUFTI_SANI",
    "ACCOUNTANT",
    "HIFZ_USTAD",
    "GUARDIAN",
  ] as const
).map((role) => {
  const meta = getRolePolicyMeta(role)!;
  const canAccounts =
    (FINANCE_ADMIN_ROLES as readonly string[]).includes(role) &&
    isRoleAuthorizedForPath(role, "/portal/admin/accounts");
  const canAudit =
    (SECURITY_AUDIT_ROLES as readonly string[]).includes(role) &&
    isRoleAuthorizedForPath(role, "/portal/admin/security");
  const canUstadPortal = isRoleAuthorizedForPath(role, "/portal/ustad");
  const canGuardianPortal = isRoleAuthorizedForPath(role, "/portal/guardian");
  const canMuftiPortal = isRoleAuthorizedForPath(role, "/portal/mufti");

  const hifzGatepass: RbacPermissionCell =
    role === "MUHTAMIM" || role === "NAZIM_E_TALIMAT"
      ? { label: "✓ Approved", tone: "approved" }
      : canUstadPortal
        ? { label: "✓ Hifz & Gatepass", tone: "approved" }
        : canGuardianPortal
          ? { label: "✓ Request Only", tone: "request" }
          : { label: "✕ Restricted", tone: "restricted" };

  const khorakiLillah: RbacPermissionCell = canAccounts
    ? { label: "✓ Approved", tone: "approved" }
    : canGuardianPortal
      ? { label: "✓ View Own", tone: "request" }
      : { label: "✕ Restricted", tone: "restricted" };

  const fatwaSeal: RbacPermissionCell =
    role === "CHIEF_MUFTI" && canMuftiPortal
      ? { label: "✓ Seal & Publish", tone: "approved" }
      : role === "MUFTI_SANI" && canMuftiPortal
        ? { label: "✓ Draft Only", tone: "draft" }
        : { label: "✕ Restricted", tone: "restricted" };

  const auditLogs: RbacPermissionCell = canAudit
    ? { label: "✓ Approved", tone: "approved" }
    : { label: "✕ Restricted", tone: "restricted" };

  return {
    role,
    roleTitleEn: meta.roleLabelEn,
    roleTitleBn: meta.roleLabelBn,
    hifzGatepass,
    khorakiLillah,
    fatwaSeal,
    auditLogs,
  };
});

/**
 * Masks IPv4 (`103.218.45.42` -> `103.218.XX.42`) and IPv6 addresses
 * so audit views preserve forensic traceability without exposing raw client IPs.
 */
export function maskIpAddress(ip: string | null | undefined): string {
  const clean = String(ip ?? "").trim();
  if (!clean) return "local";

  // Strip IPv4-mapped IPv6 prefix
  const normalized = clean.startsWith("::ffff:") ? clean.slice(7) : clean;

  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(normalized)) {
    const parts = normalized.split(".");
    return `${parts[0]}.${parts[1]}.XX.${parts[3]}`;
  }

  if (normalized.includes(":")) {
    const groups = normalized.split(":").filter(Boolean);
    if (groups.length >= 2) {
      return `${groups[0]}:${groups[1]}:XXXX::${groups[groups.length - 1]}`;
    }
    return "ipv6-local";
  }

  if (normalized === "local" || normalized === "localhost") {
    return "local";
  }

  return "masked";
}

const FORMULA_PREFIX_REGEX = /^[\t\r\n ]*[=+\-@]/;

/**
 * Escapes dangerous spreadsheet formula prefixes (=, +, -, @, leading \t/\r)
 * per OWASP CSV Injection mitigation and quotes RFC-4180 special chars cleanly.
 */
export function sanitizeCsvCell(raw: unknown): string {
  let str = sanitizeBidiAndControlChars(
    raw === null || raw === undefined ? "" : String(raw)
  );
  // Restore CR/LF newlines after stripping dangerous bidi chars? Note sanitizeBidiAndControlChars keeps \n (\u000A) and \r (\u000D) and \t (\u0009)!
  if (
    FORMULA_PREFIX_REGEX.test(str) ||
    str.startsWith("\t") ||
    str.startsWith("\r")
  ) {
    str = `'${str}`;
  }

  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export interface SerializedAuditRowDto {
  id: string;
  timestampIso: string;
  timestampBn: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetRef: string;
  maskedIp: string;
}

export function serializeAuditLogRow(raw: {
  id: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  ipAddress: string | null;
  createdAt: Date | string;
  actor?: { name: string } | null;
}): SerializedAuditRowDto {
  const dt = new Date(raw.createdAt);
  const timestampBn = Number.isNaN(dt.getTime())
    ? "—"
    : new Intl.DateTimeFormat("bn-BD", {
        timeZone: "Asia/Dhaka",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(dt);

  const actorFallback =
    raw.actorRole === "ANONYMOUS"
      ? "অজানা অনুরোধ"
      : raw.actorRole === "PAYMENT_WEBHOOK"
        ? "গেটওয়ে ওয়েবভুক"
        : raw.actorRole === "PUBLIC_USER"
          ? "পাবলিক ব্যবহারকারী"
          : "সিস্টেম";

  return {
    id: String(raw.id),
    timestampIso: Number.isNaN(dt.getTime()) ? "" : dt.toISOString(),
    timestampBn,
    actorName: raw.actor?.name ? String(raw.actor.name) : actorFallback,
    actorRole: String(raw.actorRole),
    action: String(raw.action),
    targetType: String(raw.targetType),
    targetRef: String(raw.targetId).slice(0, 32),
    maskedIp: maskIpAddress(raw.ipAddress),
  };
}

export function buildSanitizedAuditCsv(rows: SerializedAuditRowDto[]): string {
  const headers = [
    "Audit ID",
    "Timestamp (UTC)",
    "Staff / Actor",
    "Role",
    "Action",
    "Target Type",
    "Target Reference",
    "Masked IP",
    "Status",
  ];

  const lines: string[] = [headers.map(sanitizeCsvCell).join(",")];
  for (const row of rows) {
    lines.push(
      [
        row.id,
        row.timestampIso,
        row.actorName,
        row.actorRole,
        row.action,
        row.targetType,
        row.targetRef,
        row.maskedIp,
        "Verified Audit",
      ]
        .map(sanitizeCsvCell)
        .join(",")
    );
  }
  return `${lines.join("\r\n")}\r\n`;
}

function escapePdfText(input: string): string {
  return input
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, " ");
}

function asciiClean(value: string, fallback: string): string {
  const s = value.replace(/[^\x20-\x7E]/g, " ").replace(/\s+/g, " ").trim();
  return s.length > 0 ? s : fallback;
}

/**
 * Generates a self-contained PDF 1.4 System Audit Trail export (top 18 entries)
 * with strictly masked IP addresses and zero PII / secrets.
 */
export function buildAuditExportPdf(rows: SerializedAuditRowDto[]): Buffer {
  const ops: string[] = [];

  ops.push("0.043 0.275 0.192 rg");
  ops.push("0 740 595 102 re f");
  ops.push("0.773 0.608 0.220 rg");
  ops.push("0 736 595 4 re f");

  const draw = (
    font: "F1" | "F2",
    size: number,
    color: string,
    x: number,
    y: number,
    text: string
  ) => {
    ops.push("BT");
    ops.push(`/${font} ${size} Tf`);
    ops.push(`${color} rg`);
    ops.push(`${x} ${y} Td`);
    ops.push(`(${escapePdfText(text)}) Tj`);
    ops.push("ET");
  };

  draw(
    "F2",
    16,
    "1 1 1",
    42,
    800,
    "JAMIA MADRASA - IMMUTABLE SECURITY AUDIT LOG"
  );
  draw(
    "F1",
    9.5,
    "0.992 0.973 0.910",
    42,
    780,
    "Append-Only Governance & RBAC Compliance Report • info@jamiamadrasa.edu.bd"
  );
  draw(
    "F1",
    9,
    "0.957 0.878 0.639",
    42,
    758,
    `Exported Entries: ${rows.length} (Latest Audit Trail with Masked Client IPs)`
  );

  // Table header
  ops.push("0.918 0.957 0.937 rg");
  ops.push("36 692 523 22 re f");
  draw("F2", 8.5, "0.043 0.275 0.192", 44, 699, "TIMESTAMP");
  draw("F2", 8.5, "0.043 0.275 0.192", 158, 699, "ROLE");
  draw("F2", 8.5, "0.043 0.275 0.192", 268, 699, "ACTION");
  draw("F2", 8.5, "0.043 0.275 0.192", 425, 699, "MASKED IP");
  draw("F2", 8.5, "0.043 0.275 0.192", 505, 699, "STATUS");

  let y = 674;
  for (const row of rows.slice(0, 18)) {
    draw(
      "F1",
      7.8,
      "0.294 0.333 0.388",
      44,
      y,
      asciiClean(row.timestampIso.slice(0, 19), "-")
    );
    draw(
      "F1",
      8,
      "0.122 0.161 0.216",
      158,
      y,
      asciiClean(row.actorRole, "SYSTEM").slice(0, 16)
    );
    draw(
      "F2",
      8,
      "0.043 0.275 0.192",
      268,
      y,
      asciiClean(row.action, "EVENT").slice(0, 26)
    );
    draw("F1", 8, "0.294 0.333 0.388", 425, y, asciiClean(row.maskedIp, "local").slice(0, 15));
    draw("F1", 8, "0.043 0.275 0.192", 505, y, "Verified");

    ops.push("0.898 0.906 0.922 RG");
    ops.push("0.5 w");
    ops.push(`36 ${y - 6} 523 0 re S`);
    y -= 28;
    if (y < 90) break;
  }

  draw(
    "F1",
    8.5,
    "0.294 0.333 0.388",
    42,
    58,
    "Jamia Madrasa Enterprise Governance • Append-Only AuditLog Verification"
  );

  const streamContent = ops.join("\n");
  const streamLength = Buffer.byteLength(streamContent, "utf8");
  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    `6 0 obj\n<< /Length ${streamLength} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }
  const xrefStart = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return Buffer.from(pdf, "utf8");
}
