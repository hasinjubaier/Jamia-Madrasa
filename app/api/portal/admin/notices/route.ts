import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { TOP_ADMIN_ROLES } from "@/lib/auth/rbac-rules";
import { requireApiPortalRoles } from "@/lib/portal/auth-guard";
import { validateNoticeCmsPayload } from "@/lib/validation/admin-provisioning";
import { safeRevalidatePath, safeRevalidateTag } from "@/lib/cache/public-queries";

export async function POST(request: NextRequest) {
  const auth = await requireApiPortalRoles(request, TOP_ADMIN_ROLES);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "অবৈধ JSON অনুরোধ।" },
      { status: 400 }
    );
  }

  const parsed = validateNoticeCmsPayload(body);
  if (!parsed.valid || !parsed.data) {
    return NextResponse.json(
      { ok: false, error: parsed.error ?? "নোটিশ তথ্য সঠিক নয়।" },
      { status: 400 }
    );
  }

  const ipAddress =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";

  try {
    const created = await prisma.$transaction(async (tx) => {
      const notice = await tx.notice.create({
        data: {
          titleBn: parsed.data!.titleBn,
          summaryBn: parsed.data!.summaryBn,
          category: parsed.data!.category,
          hijriDateLabel: parsed.data!.hijriDateLabel,
          pdfUrl: parsed.data!.pdfUrl,
          isPinned: parsed.data!.isPinned,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "NOTICE_PUBLISHED",
          targetType: "Notice",
          targetId: notice.id,
          ipAddress,
          metadata: {
            titleBn: notice.titleBn,
            category: notice.category,
            isPinned: notice.isPinned,
          },
        },
      });

      return notice;
    });

    safeRevalidateTag("notices");
    safeRevalidatePath("/notices");
    safeRevalidatePath("/");

    return NextResponse.json(
      {
        ok: true,
        notice: {
          id: created.id,
          titleBn: created.titleBn,
          summaryBn: created.summaryBn,
          category: created.category,
          hijriDateLabel: created.hijriDateLabel,
          pdfUrl: created.pdfUrl,
          isPinned: created.isPinned,
          publishedAtIso: created.publishedAt.toISOString(),
        },
        messageBn: "নতুন নোটিশ সফলভাবে পাবলিক সাইটে প্রকাশ করা হয়েছে।",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[Notice CMS Create Error]:", err);
    return NextResponse.json(
      { ok: false, error: "নোটিশ প্রকাশ করা সম্ভব হয়নি।" },
      { status: 500 }
    );
  }
}
