import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/password";
import { TOP_ADMIN_ROLES } from "@/lib/auth/rbac-rules";
import { requireApiPortalRoles } from "@/lib/portal/auth-guard";
import {
  assertAllowedFields,
  parseSafeJsonBody,
  verifySameOrigin,
} from "@/lib/security/request-guard";
import {
  checkAdminSelfLockoutGuard,
  validateUserUpdatePayload,
} from "@/lib/validation/admin-provisioning";
import { validateSafeEntityId } from "@/lib/validation/portal-ops";
import { serializeDirectoryUser } from "@/app/api/portal/admin/users/route";

export async function PATCH(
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
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const bodyCheck = await parseSafeJsonBody(request);
  if (!bodyCheck.ok) return bodyCheck.response;

  const fieldsCheck = assertAllowedFields(bodyCheck.data, [
    "isActive",
    "linkedStudentId",
    "resetPassword",
  ]);
  if (!fieldsCheck.ok) return fieldsCheck.response;

  const parsed = validateUserUpdatePayload(bodyCheck.data);
  if (!parsed.valid || !parsed.data) {
    return NextResponse.json(
      { error: parsed.error ?? "অবৈধ আপডেট তথ্য।" },
      { status: 400 }
    );
  }

  const { isActive, linkedStudentId, resetPassword } = parsed.data;
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

  try {
    const targetUser = await prisma.user.findUnique({
      where: { id: cleanId },
      select: {
        id: true,
        role: true,
        isActive: true,
      },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // CRITICAL SELF-LOCKOUT GUARD: Admin may never deactivate or demote themselves
    const selfGuard = checkAdminSelfLockoutGuard({
      actingAdminId: auth.user.id,
      targetUserId: targetUser.id,
      nextIsActive: isActive,
      targetCurrentRole: targetUser.role,
    });

    if (!selfGuard.allowed) {
      return NextResponse.json(
        { error: selfGuard.error ?? "Self-lockout forbidden" },
        { status: selfGuard.httpStatus ?? 403 }
      );
    }

    if (linkedStudentId) {
      const studentExists = await prisma.student.findUnique({
        where: { id: linkedStudentId },
        select: { id: true, isActive: true },
      });
      if (!studentExists || !studentExists.isActive) {
        return NextResponse.json(
          { error: "সক্রিয় শিক্ষার্থী খুঁজে পাওয়া যায়নি।" },
          { status: 404 }
        );
      }
    }

    const updatedUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: cleanId },
        data: {
          ...(isActive !== undefined ? { isActive } : {}),
          ...(resetPassword
            ? { passwordHash: hashPassword(resetPassword) }
            : {}),
        },
        select: {
          id: true,
          staffId: true,
          name: true,
          phone: true,
          email: true,
          role: true,
          is2faEnabled: true,
          isActive: true,
          createdAt: true,
          guardedStudents: {
            where: { isActive: true },
            select: {
              id: true,
              rollNumber: true,
              nameBn: true,
            },
          },
        },
      });

      if (linkedStudentId && user.role === "GUARDIAN") {
        await tx.student.update({
          where: { id: linkedStudentId },
          data: { guardianId: user.id },
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "USER_UPDATED",
          targetType: "User",
          targetId: user.id,
          ipAddress: clientIp,
          metadata: {
            isActiveChangedTo: isActive ?? null,
            passwordReset: Boolean(resetPassword),
            linkedStudentId: linkedStudentId ?? null,
          },
        },
      });

      return user;
    });

    return NextResponse.json(
      {
        ok: true,
        user: serializeDirectoryUser(updatedUser),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Update user error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "অ্যাকাউন্ট আপডেট করতে সার্ভার ত্রুটি হয়েছে।" },
      { status: 500 }
    );
  }
}
