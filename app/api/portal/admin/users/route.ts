import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { getRolePolicyMeta, TOP_ADMIN_ROLES } from "@/lib/auth/rbac-rules";
import { hashPassword } from "@/lib/auth/password";
import { requireApiPortalRoles } from "@/lib/portal/auth-guard";
import {
  assertAllowedFields,
  parseSafeJsonBody,
  verifySameOrigin,
} from "@/lib/security/request-guard";
import { validateProvisionUserPayload } from "@/lib/validation/admin-provisioning";
import { maskPhonePublic } from "@/lib/validation/donation";

export function serializeDirectoryUser(raw: {
  id: string;
  staffId: string | null;
  name: string;
  phone: string;
  email: string | null;
  role: string;
  is2faEnabled: boolean;
  isActive: boolean;
  createdAt: Date;
  guardedStudents?: Array<{
    id: string;
    rollNumber: string;
    nameBn: string;
  }>;
}) {
  const roleMeta = getRolePolicyMeta(raw.role);
  return {
    id: raw.id,
    staffId: raw.staffId,
    nameBn: raw.name,
    maskedPhone: maskPhonePublic(raw.phone),
    role: raw.role,
    roleLabelBn: roleMeta?.roleLabelBn ?? raw.role,
    roleLabelEn: roleMeta?.roleLabelEn ?? raw.role,
    is2faEnabled: raw.is2faEnabled,
    isActive: raw.isActive,
    createdAtIso: raw.createdAt.toISOString(),
    linkedStudents: (raw.guardedStudents ?? []).map((s) => ({
      id: s.id,
      rollNumber: s.rollNumber,
      nameBn: s.nameBn,
    })),
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireApiPortalRoles(request, TOP_ADMIN_ROLES);
  if (!auth.ok) return auth.response;

  try {
    const users = await prisma.user.findMany({
      orderBy: [{ createdAt: "desc" }],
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

    return NextResponse.json(
      {
        ok: true,
        users: users.map(serializeDirectoryUser),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Admin list users error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "ব্যবহারকারী তালিকা লোড করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  const auth = await requireApiPortalRoles(request, TOP_ADMIN_ROLES);
  if (!auth.ok) return auth.response;

  const bodyCheck = await parseSafeJsonBody(request);
  if (!bodyCheck.ok) return bodyCheck.response;

  const fieldsCheck = assertAllowedFields(bodyCheck.data, [
    "role",
    "name",
    "phone",
    "staffId",
    "email",
    "password",
    "linkedStudentId",
  ]);
  if (!fieldsCheck.ok) return fieldsCheck.response;

  const parsed = validateProvisionUserPayload(bodyCheck.data);
  if (!parsed.valid || !parsed.data) {
    return NextResponse.json(
      { error: parsed.error ?? "অবৈধ ব্যবহারকারী তথ্য।" },
      { status: 400 }
    );
  }

  const { role, name, phone, staffId, email, password, linkedStudentId } =
    parsed.data;
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

  try {
    const conflict = await prisma.user.findFirst({
      where: {
        OR: [
          { phone },
          ...(staffId ? [{ staffId }] : []),
          ...(email ? [{ email }] : []),
        ],
      },
      select: { id: true, phone: true, staffId: true },
    });

    if (conflict) {
      return NextResponse.json(
        {
          error:
            "এই মোবাইল নম্বর, স্টাফ আইডি বা ইমেইল দিয়ে ইতোমধ্যে অ্যাকাউন্ট নিবন্ধিত রয়েছে। (Duplicate account)",
        },
        { status: 409 }
      );
    }

    if (linkedStudentId) {
      const targetStudent = await prisma.student.findUnique({
        where: { id: linkedStudentId },
        select: { id: true, isActive: true },
      });
      if (!targetStudent || !targetStudent.isActive) {
        return NextResponse.json(
          { error: "সংযুক্ত করার জন্য সক্রিয় শিক্ষার্থী খুঁজে পাওয়া যায়নি।" },
          { status: 404 }
        );
      }
    }

    const passwordHash = hashPassword(password);

    const createdUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          staffId,
          name,
          phone,
          email,
          passwordHash,
          role,
          is2faEnabled: true,
          isActive: true,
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
        },
      });

      let linkedStudents: Array<{ id: string; rollNumber: string; nameBn: string }> =
        [];

      if (role === "GUARDIAN" && linkedStudentId) {
        const updatedStudent = await tx.student.update({
          where: { id: linkedStudentId },
          data: { guardianId: user.id },
          select: { id: true, rollNumber: true, nameBn: true },
        });
        linkedStudents = [updatedStudent];
      }

      const roleMeta = getRolePolicyMeta(role);
      await tx.smsLog.create({
        data: {
          phone,
          category: "ACCOUNT_PROVISIONED",
          message: `আসসালামু আলাইকুম ${name}। জামিয়া মাদ্রাসা ডিজিটাল পোর্টালে আপনার (${roleMeta?.roleLabelBn ?? role}) অ্যাকাউন্ট তৈরি হয়েছে। পোর্টালে লগইন করতে ${staffId ?? maskPhonePublic(phone)} ব্যবহার করুন।`,
          status: "DELIVERED",
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "USER_PROVISIONED",
          targetType: "User",
          targetId: user.id,
          ipAddress: clientIp,
          metadata: {
            provisionedRole: role,
            staffId,
            linkedStudentId,
          },
        },
      });

      return { ...user, guardedStudents: linkedStudents };
    });

    return NextResponse.json(
      {
        ok: true,
        user: serializeDirectoryUser(createdUser),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Provision user error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "নতুন অ্যাকাউন্ট তৈরিতে সার্ভার ত্রুটি হয়েছে।" },
      { status: 500 }
    );
  }
}
