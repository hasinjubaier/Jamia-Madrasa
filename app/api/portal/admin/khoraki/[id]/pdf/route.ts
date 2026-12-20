import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { FINANCE_ADMIN_ROLES } from "@/lib/auth/rbac-rules";
import { buildKhorakiReceiptPdf } from "@/lib/khoraki-pdf";
import { requireApiPortalRoles } from "@/lib/portal/auth-guard";
import { validateSafeEntityId } from "@/lib/validation/portal-ops";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPortalRoles(request, [
    "GUARDIAN",
    ...FINANCE_ADMIN_ROLES,
  ]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let decodedId = id;
  try {
    decodedId = decodeURIComponent(id);
  } catch {
    return NextResponse.json({ error: "Khoraki receipt not found" }, { status: 404 });
  }
  const cleanId = validateSafeEntityId(decodedId);
  if (!cleanId) {
    return NextResponse.json({ error: "Khoraki receipt not found" }, { status: 404 });
  }

  try {
    const payment = await prisma.khorakiPayment.findUnique({
      where: { id: cleanId },
      select: {
        id: true,
        receiptNo: true,
        billingMonth: true,
        amountBdt: true,
        channel: true,
        gatewayTrxId: true,
        status: true,
        createdAt: true,
        student: {
          select: {
            rollNumber: true,
            nameBn: true,
            nameEn: true,
            guardianId: true,
            department: { select: { nameEn: true } },
          },
        },
      },
    });

    if (!payment) {
      return NextResponse.json({ error: "Khoraki receipt not found" }, { status: 404 });
    }

    // Strict Guardian IDOR protection: linked guardian ONLY
    if (
      auth.user.role === "GUARDIAN" &&
      payment.student.guardianId !== auth.user.id
    ) {
      return NextResponse.json(
        {
          error:
            "অননুমোদিত প্রবেশ: আপনি কেবল আপনার সন্তানের খোরাকি রসিদ ডাউনলোড করতে পারবেন। (Forbidden IDOR)",
        },
        { status: 403 }
      );
    }

    if (payment.status !== "AUTO_VERIFIED") {
      return NextResponse.json(
        { error: "কেবল যাচাইকৃত খোরাকি রসিদ ডাউনলোড করা যাবে।" },
        { status: 400 }
      );
    }

    const dateLabelEn = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(payment.createdAt);

    const pdfBuffer = buildKhorakiReceiptPdf({
      receiptNo: payment.receiptNo,
      studentNameEn: payment.student.nameEn,
      rollNumber: payment.student.rollNumber,
      departmentNameEn: payment.student.department.nameEn,
      billingMonth: payment.billingMonth,
      amountBdt: payment.amountBdt,
      channel: payment.channel,
      gatewayTrxId: payment.gatewayTrxId,
      dateLabelEn,
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="khoraki-${payment.receiptNo}.pdf"`,
        "Content-Length": String(pdfBuffer.length),
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Khoraki PDF export error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "খোরাকি রসিদ PDF তৈরি করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
