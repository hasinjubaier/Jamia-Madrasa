import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import {
  ACADEMIC_OPS_ROLES,
  isAcademicOpsRole,
  requireApiPortalRoles,
} from "@/lib/portal/auth-guard";
import { buildGatepassSlipPdf } from "@/lib/gatepass-pdf";
import { validateSafeEntityId } from "@/lib/validation/portal-ops";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPortalRoles(request, [
    "GUARDIAN",
    ...ACADEMIC_OPS_ROLES,
  ]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let decodedId = id;
  try {
    decodedId = decodeURIComponent(id);
  } catch {
    return NextResponse.json({ error: "Gatepass not found" }, { status: 404 });
  }
  const cleanId = validateSafeEntityId(decodedId);
  if (!cleanId) {
    return NextResponse.json({ error: "Gatepass not found" }, { status: 404 });
  }

  try {
    const gatepass = await prisma.gatepassRequest.findUnique({
      where: { id: cleanId },
      select: {
        id: true,
        status: true,
        leaveDays: true,
        reason: true,
        requestedByName: true,
        makerUstadName: true,
        updatedAt: true,
        student: {
          select: {
            rollNumber: true,
            nameBn: true,
            nameEn: true,
            section: true,
            guardianId: true,
            department: {
              select: {
                nameBn: true,
                nameEn: true,
              },
            },
          },
        },
        approvedBy: {
          select: {
            name: true,
            role: true,
          },
        },
      },
    });

    if (!gatepass) {
      return NextResponse.json({ error: "Gatepass not found" }, { status: 404 });
    }

    // Strict Guardian IDOR protection: guardian can download ONLY their own child's slip
    if (
      auth.user.role === "GUARDIAN" &&
      gatepass.student.guardianId !== auth.user.id
    ) {
      return NextResponse.json(
        {
          error:
            "অননুমোদিত প্রবেশ: আপনি কেবল আপনার সন্তানের অনুমোদিত গেটপাস স্লিপ ডাউনলোড করতে পারবেন। (Forbidden IDOR)",
        },
        { status: 403 }
      );
    }

    if (auth.user.role !== "GUARDIAN" && !isAcademicOpsRole(auth.user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (gatepass.status !== "APPROVED") {
      return NextResponse.json(
        {
          error:
            "কেবল অনুমোদিত (APPROVED) গেটপাস আবেদনের স্লিপ ডাউনলোড করা যাবে।",
        },
        { status: 400 }
      );
    }

    const issuedDateEn = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(gatepass.updatedAt);

    const pdfBuffer = buildGatepassSlipPdf({
      gatepassId: gatepass.id,
      studentNameEn: gatepass.student.nameEn,
      rollNumber: gatepass.student.rollNumber,
      departmentNameEn: gatepass.student.department.nameEn,
      section: gatepass.student.section,
      leaveDays: gatepass.leaveDays,
      reason: gatepass.reason,
      pickupPersonName: gatepass.requestedByName,
      makerName: gatepass.makerUstadName,
      approverName: gatepass.approvedBy?.name ?? "Academic Authority",
      approverRole: gatepass.approvedBy?.role ?? "NAZIM_E_TALIMAT",
      issuedDateEn,
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="gatepass-${gatepass.student.rollNumber}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Gatepass PDF generation error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "গেটপাস স্লিপ তৈরি করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
