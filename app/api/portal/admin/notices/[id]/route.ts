import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { TOP_ADMIN_ROLES } from "@/lib/auth/rbac-rules";
import { requireApiPortalRoles } from "@/lib/portal/auth-guard";
import {
  assertAllowedFields,
  parseSafeJsonBody,
  verifySameOrigin,
} from "@/lib/security/request-guard";
import {
  resolveNoticeCategoryLabelBn,
  validateSafeEntityId,
} from "@/lib/validation/admin-provisioning";
import { hasUnsafeTextPattern, sanitizePortalText } from "@/lib/validation/portal-ops";
import { safeRevalidatePath, safeRevalidateTag } from "@/lib/cache/public-queries";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  const auth = await requireApiPortalRoles(request, TOP_ADMIN_ROLES);
  if (!auth.ok) return auth.response;

  const { id: rawId } = await context.params;
  const noticeId = validateSafeEntityId(rawId);
  if (!noticeId) {
    return NextResponse.json(
      { ok: false, error: "অবৈধ নোটিশ আইডি।" },
      { status: 400 }
    );
  }

  const bodyCheck = await parseSafeJsonBody(request);
  if (!bodyCheck.ok) return bodyCheck.response;

  const fieldsCheck = assertAllowedFields(bodyCheck.data, [
    "isPinned",
    "titleBn",
    "summaryBn",
    "category",
    "pdfUrl",
    "hijriDateLabel",
  ]);
  if (!fieldsCheck.ok) return fieldsCheck.response;

  const rec = bodyCheck.data;
  const existing = await prisma.notice.findUnique({ where: { id: noticeId } });
  if (!existing) {
    return NextResponse.json(
      { ok: false, error: "নোটিশটি খুঁজে পাওয়া যায়নি।" },
      { status: 404 }
    );
  }

  const updates: {
    isPinned?: boolean;
    titleBn?: string;
    summaryBn?: string;
    category?: string;
  } = {};

  if (rec.isPinned !== undefined) {
    if (typeof rec.isPinned !== "boolean") {
      return NextResponse.json(
        { ok: false, error: "isPinned অবশ্যই boolean হতে হবে।" },
        { status: 400 }
      );
    }
    updates.isPinned = rec.isPinned;
  }

  if (typeof rec.titleBn === "string") {
    if (hasUnsafeTextPattern(rec.titleBn)) {
      return NextResponse.json(
        { ok: false, error: "নোটিশ শিরোনামে অবৈধ স্ক্রিপ্ট অনুমোদিত নয়।" },
        { status: 400 }
      );
    }
    const clean = sanitizePortalText(rec.titleBn);
    if (clean.length < 5 || clean.length > 200) {
      return NextResponse.json(
        { ok: false, error: "শিরোনাম ৫–২০০ অক্ষরের মধ্যে দিন।" },
        { status: 400 }
      );
    }
    updates.titleBn = clean;
  }

  if (typeof rec.summaryBn === "string") {
    if (hasUnsafeTextPattern(rec.summaryBn)) {
      return NextResponse.json(
        { ok: false, error: "নোটিশ বিবরণে অবৈধ স্ক্রিপ্ট অনুমোদিত নয়।" },
        { status: 400 }
      );
    }
    const clean = rec.summaryBn.trim();
    if (clean.length < 10 || clean.length > 2000) {
      return NextResponse.json(
        { ok: false, error: "সারসংক্ষেপ ১০–২০০০ অক্ষরের মধ্যে দিন।" },
        { status: 400 }
      );
    }
    updates.summaryBn = clean;
  }

  if (rec.category !== undefined) {
    const resolved = resolveNoticeCategoryLabelBn(rec.category);
    if (!resolved) {
      return NextResponse.json(
        { ok: false, error: "সঠিক ক্যাটাগরি নির্বাচন করুন।" },
        { status: 400 }
      );
    }
    updates.category = resolved;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { ok: false, error: "আপডেটের জন্য অন্তত একটি তথ্য প্রদান করুন।" },
      { status: 400 }
    );
  }

  const ipAddress =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const next = await tx.notice.update({
        where: { id: noticeId },
        data: updates,
      });

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "NOTICE_UPDATED",
          targetType: "Notice",
          targetId: noticeId,
          ipAddress,
          metadata: {
            isPinned: next.isPinned,
            titleBn: next.titleBn,
          },
        },
      });

      return next;
    });

    safeRevalidateTag("notices");
    safeRevalidatePath("/notices");
    safeRevalidatePath("/");

    return NextResponse.json({
      ok: true,
      notice: {
        id: updated.id,
        titleBn: updated.titleBn,
        summaryBn: updated.summaryBn,
        category: updated.category,
        hijriDateLabel: updated.hijriDateLabel,
        pdfUrl: updated.pdfUrl,
        isPinned: updated.isPinned,
        publishedAtIso: updated.publishedAt.toISOString(),
      },
      messageBn: "নোটিশের তথ্য সফলভাবে হালনাগাদ হয়েছে।",
    });
  } catch (err) {
    console.error("[Notice CMS Update Error]:", formatSafeDbErrorLog(err));
    return NextResponse.json(
      { ok: false, error: "নোটিশ আপডেট করা সম্ভব হয়নি।" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  const auth = await requireApiPortalRoles(request, TOP_ADMIN_ROLES);
  if (!auth.ok) return auth.response;

  const { id: rawId } = await context.params;
  const noticeId = validateSafeEntityId(rawId);
  if (!noticeId) {
    return NextResponse.json(
      { ok: false, error: "অবৈধ নোটিশ আইডি।" },
      { status: 400 }
    );
  }

  const existing = await prisma.notice.findUnique({ where: { id: noticeId } });
  if (!existing) {
    return NextResponse.json(
      { ok: false, error: "নোটিশটি খুঁজে পাওয়া যায়নি।" },
      { status: 404 }
    );
  }

  const ipAddress =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";

  try {
    await prisma.$transaction(async (tx) => {
      await tx.notice.delete({ where: { id: noticeId } });

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "NOTICE_DELETED",
          targetType: "Notice",
          targetId: noticeId,
          ipAddress,
          metadata: {
            deletedTitleBn: existing.titleBn,
          },
        },
      });
    });

    safeRevalidateTag("notices");
    safeRevalidatePath("/notices");
    safeRevalidatePath("/");

    return NextResponse.json({
      ok: true,
      deletedId: noticeId,
      messageBn: "নোটিশটি স্থায়ীভাবে অপসারণ করা হয়েছে।",
    });
  } catch (err) {
    console.error("[Notice CMS Delete Error]:", formatSafeDbErrorLog(err));
    return NextResponse.json(
      { ok: false, error: "নোটিশ অপসারণ করা সম্ভব হয়নি।" },
      { status: 500 }
    );
  }
}
