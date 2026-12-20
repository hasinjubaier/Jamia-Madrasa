import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { SECURITY_AUDIT_ROLES } from "@/lib/auth/rbac-rules";
import { requireApiPortalRoles } from "@/lib/portal/auth-guard";
import {
  buildAuditExportPdf,
  buildSanitizedAuditCsv,
  serializeAuditLogRow,
} from "@/lib/portal/security-audit";

export async function GET(request: NextRequest) {
  // Restricted strictly to Top Security Oversight Roles (MUHTAMIM, NAZIM_E_TALIMAT, CHIEF_MUFTI)
  // ACCOUNTANT, MUFTI_SANI, HIFZ_USTAD, GUARDIAN receive 403 Forbidden
  const auth = await requireApiPortalRoles(request, SECURITY_AUDIT_ROLES);
  if (!auth.ok) return auth.response;

  const { searchParams } = request.nextUrl;
  const format = (searchParams.get("format") ?? "csv").trim().toLowerCase();
  if (format !== "csv" && format !== "pdf") {
    return NextResponse.json(
      { error: "Supported export formats are csv and pdf" },
      { status: 400 }
    );
  }

  const rawAction = searchParams.get("action")?.trim() ?? "";
  let actionFilter: string | undefined;
  if (rawAction && rawAction !== "ALL") {
    if (!/^[A-Z0-9_]{2,48}$/.test(rawAction)) {
      return NextResponse.json(
        { error: "Invalid audit action filter" },
        { status: 400 }
      );
    }
    actionFilter = rawAction;
  }

  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

  try {
    const logs = await prisma.auditLog.findMany({
      where: actionFilter ? { action: actionFilter } : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        actorRole: true,
        action: true,
        targetType: true,
        targetId: true,
        ipAddress: true,
        createdAt: true,
        actor: {
          select: { name: true },
        },
      },
    });

    const rows = logs.map(serializeAuditLogRow);

    await prisma.auditLog.create({
      data: {
        actorId: auth.user.id,
        actorRole: auth.user.role,
        action: "AUDIT_LOG_EXPORTED",
        targetType: "AuditLog",
        targetId: format.toUpperCase(),
        ipAddress: clientIp,
        metadata: {
          format,
          exportedCount: rows.length,
          actionFilter: actionFilter ?? "ALL",
        },
      },
    });

    if (format === "pdf") {
      const pdfBuffer = buildAuditExportPdf(rows);
      return new NextResponse(new Uint8Array(pdfBuffer), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": 'attachment; filename="jamia-audit-trail.pdf"',
          "Content-Length": String(pdfBuffer.length),
          "Cache-Control": "private, no-store",
        },
      });
    }

    const csvText = buildSanitizedAuditCsv(rows);
    return new NextResponse(csvText, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="jamia-audit-trail.csv"',
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Audit log export error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "অডিট লগ এক্সপোর্ট করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
