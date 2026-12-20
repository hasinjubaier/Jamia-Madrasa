import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/password";
import { TOP_ADMIN_ROLES } from "@/lib/auth/rbac-rules";
import { safeRevalidateTag } from "@/lib/cache/public-queries";
import { requireApiPortalRoles } from "@/lib/portal/auth-guard";
import {
  assertAllowedFields,
  parseSafeJsonBody,
  verifySameOrigin,
} from "@/lib/security/request-guard";
import { normalizeBdPhone, normalizeDigits } from "@/lib/validation/admission";
import { validateAdmissionDecisionPayload } from "@/lib/validation/admin-provisioning";
import { validateSafeEntityId } from "@/lib/validation/portal-ops";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  const auth = await requireApiPortalRoles(request, TOP_ADMIN_ROLES);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const cleanId = validateSafeEntityId(decodeURIComponent(id));
  if (!cleanId) {
    return NextResponse.json(
      { error: "ভর্তি আবেদন খুঁজে পাওয়া যায়নি।" },
      { status: 404 }
    );
  }

  const bodyCheck = await parseSafeJsonBody(request);
  if (!bodyCheck.ok) return bodyCheck.response;

  const fieldsCheck = assertAllowedFields(bodyCheck.data, [
    "decision",
    "remark",
  ]);
  if (!fieldsCheck.ok) return fieldsCheck.response;

  const parsed = validateAdmissionDecisionPayload(bodyCheck.data);
  if (!parsed.valid || !parsed.data) {
    return NextResponse.json(
      { error: parsed.error ?? "অবৈধ সিদ্ধান্ত তথ্য।" },
      { status: 400 }
    );
  }

  const { decision, remark } = parsed.data;
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

  try {
    const app = await prisma.admissionApplication.findUnique({
      where: { id: cleanId },
      select: {
        id: true,
        rollNumber: true,
        hijriSession: true,
        studentNameBn: true,
        studentNameEn: true,
        departmentId: true,
        residentialType: true,
        guardianName: true,
        guardianPhone: true,
        status: true,
      },
    });

    if (!app) {
      return NextResponse.json(
        { error: "ভর্তি আবেদন খুঁজে পাওয়া যায়নি।" },
        { status: 404 }
      );
    }

    if (app.status !== "PENDING_EXAM") {
      return NextResponse.json(
        {
          error:
            "এই ভর্তি আবেদনের ওপর ইতোমধ্যে চূড়ান্ত সিদ্ধান্ত গৃহীত হয়েছে। (Already processed)",
        },
        { status: 409 }
      );
    }

    const normalizedGuardianPhone = normalizeBdPhone(
      normalizeDigits(app.guardianPhone)
    );

    if (decision === "REJECT") {
      const rejected = await prisma.$transaction(async (tx) => {
        const atomic = await tx.admissionApplication.updateMany({
          where: { id: cleanId, status: "PENDING_EXAM" },
          data: { status: "REJECTED" },
        });
        if (atomic.count === 0) return false;

        await tx.smsLog.create({
          data: {
            phone: normalizedGuardianPhone,
            category: "ADMISSION_REJECTED",
            message: `ভর্তি ফলাফল: ${app.studentNameBn} (রোল: ${app.rollNumber}) এবারের ভর্তি পরীক্ষায় উত্তীর্ণ হতে পারেননি। পরবর্তী সেশনে আবার চেষ্টা করার জন্য অনুরোধ করা হলো। - জামিয়া মাদ্রাসা`,
            status: "DELIVERED",
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: auth.user.id,
            actorRole: auth.user.role,
            action: "ADMISSION_REJECTED",
            targetType: "AdmissionApplication",
            targetId: cleanId,
            ipAddress: clientIp,
            metadata: { rollNumber: app.rollNumber, remark },
          },
        });

        return true;
      });

      if (!rejected) {
        return NextResponse.json(
          { error: "আবেদনটি ইতোমধ্যে প্রক্রিয়া করা হয়েছে।" },
          { status: 409 }
        );
      }

      return NextResponse.json(
        { ok: true, id: cleanId, status: "REJECTED" },
        { status: 200 }
      );
    }

    // ADMIT -> Atomic Enrollment & Guardian Provisioning
    const outcome = await prisma.$transaction(async (tx) => {
      const atomic = await tx.admissionApplication.updateMany({
        where: { id: cleanId, status: "PENDING_EXAM" },
        data: { status: "ADMITTED" },
      });
      if (atomic.count === 0) return null;

      let guardianUser = await tx.user.findUnique({
        where: { phone: normalizedGuardianPhone },
        select: { id: true, name: true, role: true },
      });

      if (!guardianUser) {
        const tempPassHash = hashPassword(randomBytes(12).toString("hex"));
        guardianUser = await tx.user.create({
          data: {
            name: app.guardianName,
            phone: normalizedGuardianPhone,
            passwordHash: tempPassHash,
            role: "GUARDIAN",
            is2faEnabled: true,
            isActive: true,
          },
          select: { id: true, name: true, role: true },
        });
      }

      const rollCollision = await tx.student.findUnique({
        where: { rollNumber: app.rollNumber },
        select: { id: true },
      });
      const studentRollNumber = rollCollision
        ? `${app.rollNumber}-${randomBytes(2).toString("hex").toUpperCase()}`
        : app.rollNumber;

      const createdStudent = await tx.student.create({
        data: {
          rollNumber: studentRollNumber,
          nameBn: app.studentNameBn,
          nameEn: app.studentNameEn,
          departmentId: app.departmentId,
          section: app.hijriSession,
          residentialType: app.residentialType,
          isLillahOrphan: false,
          monthlyKhoraki:
            app.residentialType === "ABASHIK_BOARDING" ? 2500 : 0,
          guardianId: guardianUser.id,
          isActive: true,
        },
        select: { id: true, rollNumber: true },
      });

      await tx.smsLog.create({
        data: {
          phone: normalizedGuardianPhone,
          category: "ADMISSION_APPROVED",
          message: `মোবারকবাদ! ${app.studentNameBn} জামিয়া মাদ্রাসায় ভর্তির জন্য চূড়ান্তভাবে মনোনীত হয়েছেন। ছাত্র রোল: ${createdStudent.rollNumber}। আপনার অভিভাবক অ্যাকাউন্ট সক্রিয় করতে /activate ভিজিট করুন। - জামিয়া মাদ্রাসা`,
          status: "DELIVERED",
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "ADMISSION_ADMITTED_AND_PROVISIONED",
          targetType: "AdmissionApplication",
          targetId: cleanId,
          ipAddress: clientIp,
          metadata: {
            studentId: createdStudent.id,
            studentRollNumber: createdStudent.rollNumber,
            guardianUserId: guardianUser.id,
            remark,
          },
        },
      });

      return {
        studentId: createdStudent.id,
        studentRollNumber: createdStudent.rollNumber,
        guardianUserId: guardianUser.id,
      };
    });

    if (!outcome) {
      return NextResponse.json(
        { error: "আবেদনটি ইতোমধ্যে প্রক্রিয়া করা হয়েছে।" },
        { status: 409 }
      );
    }

    safeRevalidateTag("results-meta");

    return NextResponse.json(
      {
        ok: true,
        id: cleanId,
        status: "ADMITTED",
        ...outcome,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Admission decision error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "ভর্তি অনুমোদন প্রক্রিয়ায় সার্ভার ত্রুটি হয়েছে।" },
      { status: 500 }
    );
  }
}
