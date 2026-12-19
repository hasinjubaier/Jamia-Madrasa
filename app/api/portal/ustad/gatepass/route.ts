import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  ACADEMIC_OPS_ROLES,
  requireApiPortalRoles,
} from "@/lib/portal/auth-guard";
import { validateGatepassRequestPayload } from "@/lib/validation/portal-ops";

export async function POST(request: NextRequest) {
  const auth = await requireApiPortalRoles(request, ACADEMIC_OPS_ROLES);
  if (!auth.ok) return auth.response;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "অবৈধ অনুরোধ ফরম্যাট। (Invalid JSON payload)" },
      { status: 400 }
    );
  }

  const parsed = validateGatepassRequestPayload(rawBody);
  if (!parsed.valid || !parsed.data) {
    return NextResponse.json(
      { error: parsed.error ?? "সঠিক গেটপাস সুপারিশ তথ্য দিন।" },
      { status: 400 }
    );
  }

  const { studentId, leaveDays, reason, pickupPersonName } = parsed.data;
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

  try {
    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: { id: true, isActive: true },
    });

    if (!student || !student.isActive) {
      return NextResponse.json(
        { error: "সক্রিয় শিক্ষার্থী পাওয়া যায়নি।" },
        { status: 404 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const gatepass = await tx.gatepassRequest.create({
        data: {
          studentId: student.id,
          requestedByName: pickupPersonName,
          reason,
          leaveDays,
          makerUstadName: auth.user.name,
          status: "PENDING",
          guardianSmsSent: false,
        },
        select: { id: true, status: true },
      });

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "GATEPASS_REQUESTED",
          targetType: "GatepassRequest",
          targetId: gatepass.id,
          ipAddress: clientIp,
          metadata: {
            studentId: student.id,
            leaveDays,
            makerRole: auth.user.role,
          },
        },
      });

      return gatepass;
    });

    return NextResponse.json(
      { ok: true, id: created.id, status: created.status },
      { status: 201 }
    );
  } catch (error) {
    console.error("Ustad gatepass create error:", error);
    return NextResponse.json(
      { error: "গেটপাস সুপারিশ সংরক্ষণে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
