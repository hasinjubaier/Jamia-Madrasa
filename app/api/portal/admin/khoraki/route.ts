import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { FINANCE_ADMIN_ROLES } from "@/lib/auth/rbac-rules";
import { safeRevalidateTag } from "@/lib/cache/public-queries";
import { toBanglaDigits } from "@/lib/hijri";
import { buildUnifiedLedgerRows } from "@/lib/portal/accounts-ledger";
import { requireApiPortalRoles } from "@/lib/portal/auth-guard";
import {
  assertAllowedFields,
  parseSafeJsonBody,
  verifySameOrigin,
} from "@/lib/security/request-guard";
import { validateKhorakiPayload } from "@/lib/validation/khoraki";

export async function POST(request: NextRequest) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  const auth = await requireApiPortalRoles(request, FINANCE_ADMIN_ROLES);
  if (!auth.ok) return auth.response;

  const bodyCheck = await parseSafeJsonBody(request);
  if (!bodyCheck.ok) return bodyCheck.response;

  const fieldsCheck = assertAllowedFields(bodyCheck.data, [
    "studentId",
    "billingMonth",
    "amountBdt",
    "channel",
    "referenceNote",
  ]);
  if (!fieldsCheck.ok) return fieldsCheck.response;

  const parsed = validateKhorakiPayload(bodyCheck.data);
  if (!parsed.valid || !parsed.data) {
    return NextResponse.json(
      { error: parsed.error ?? "সঠিক খোরাকি পেমেন্ট তথ্য দিন।" },
      { status: 400 }
    );
  }

  const { studentId, billingMonth, amountBdt, channel, referenceNote } =
    parsed.data;
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

  try {
    const [student, existingPaid] = await Promise.all([
      prisma.student.findUnique({
        where: { id: studentId },
        select: {
          id: true,
          rollNumber: true,
          nameBn: true,
          nameEn: true,
          isActive: true,
          guardian: { select: { phone: true } },
        },
      }),
      prisma.khorakiPayment.findFirst({
        where: {
          studentId,
          billingMonth: { equals: billingMonth, mode: "insensitive" },
          status: "AUTO_VERIFIED",
        },
        select: { id: true, receiptNo: true },
      }),
    ]);

    if (!student || !student.isActive) {
      return NextResponse.json(
        { error: "সক্রিয় শিক্ষার্থী খুঁজে পাওয়া যায়নি। (Student not found)" },
        { status: 404 }
      );
    }

    if (existingPaid) {
      return NextResponse.json(
        {
          error: `${student.nameBn}-এর ${billingMonth} মাসের খোরাকি ইতোমধ্যে পরিশোধিত (রসিদ: ${existingPaid.receiptNo})।`,
        },
        { status: 409 }
      );
    }

    const suffixHex = randomBytes(3).toString("hex").toUpperCase();
    const receiptNo = `JM-KHK-1448-${suffixHex}`;
    const trxId = `KHR-${Date.now().toString(36).toUpperCase()}-${suffixHex}`;

    const created = await prisma.$transaction(async (tx) => {
      const payment = await tx.khorakiPayment.create({
        data: {
          receiptNo,
          studentId: student.id,
          billingMonth,
          amountBdt,
          channel,
          gatewayTrxId: trxId,
          status: "AUTO_VERIFIED",
        },
      });

      if (student.guardian?.phone) {
        await tx.smsLog.create({
          data: {
            phone: student.guardian.phone,
            category: "KHORAKI_PAYMENT",
            message: `মাসিক খোরাকি পরিশোধ — ${student.nameBn} (${billingMonth}): ৳${toBanglaDigits(amountBdt)}/- গৃহীত। রসিদ নং: ${receiptNo}। - জামিয়া মাদ্রাসা`,
            status: "DELIVERED",
          },
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "KHORAKI_RECORDED",
          targetType: "KhorakiPayment",
          targetId: payment.id,
          ipAddress: clientIp,
          metadata: {
            receiptNo,
            studentId: student.id,
            rollNumber: student.rollNumber,
            billingMonth,
            amountBdt,
            channel,
            referenceNote,
          },
        },
      });

      return payment;
    });

    safeRevalidateTag("donation-summary");

    const serializedRows = buildUnifiedLedgerRows([], [
      {
        ...created,
        student: {
          rollNumber: student.rollNumber,
          nameBn: student.nameBn,
          nameEn: student.nameEn,
        },
      },
    ]);

    return NextResponse.json(
      {
        ok: true,
        id: created.id,
        receiptNo: created.receiptNo,
        billingMonth: created.billingMonth,
        amountBdt: created.amountBdt,
        channel: created.channel,
        row: serializedRows[0],
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Record Khoraki error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "খোরাকি এন্ট্রি সংরক্ষণে সার্ভার ত্রুটি হয়েছে।" },
      { status: 500 }
    );
  }
}
