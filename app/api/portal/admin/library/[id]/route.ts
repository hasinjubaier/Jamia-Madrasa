import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { TOP_ADMIN_ROLES } from "@/lib/auth/rbac-rules";
import { requireApiPortalRoles } from "@/lib/portal/auth-guard";
import { verifySameOrigin } from "@/lib/security/request-guard";
import { validateSafeEntityId } from "@/lib/validation/admin-provisioning";
import { safeRevalidatePath } from "@/lib/cache/public-queries";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  const auth = await requireApiPortalRoles(request, TOP_ADMIN_ROLES);
  if (!auth.ok) return auth.response;

  const { id: rawId } = await context.params;
  const itemId = validateSafeEntityId(rawId);
  if (!itemId) {
    return NextResponse.json(
      { ok: false, error: "অবৈধ লাইব্রেরি আইডি।" },
      { status: 400 }
    );
  }

  const existing = await prisma.digitalLibraryItem.findUnique({
    where: { id: itemId },
  });
  if (!existing) {
    return NextResponse.json(
      { ok: false, error: "ডিজিটাল লাইব্রেরি আইটেমটি পাওয়া যায়নি।" },
      { status: 404 }
    );
  }

  const ipAddress =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";

  try {
    await prisma.$transaction(async (tx) => {
      await tx.digitalLibraryItem.delete({ where: { id: itemId } });

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "LIBRARY_ITEM_DELETED",
          targetType: "DigitalLibraryItem",
          targetId: itemId,
          ipAddress,
          metadata: {
            deletedTitleBn: existing.titleBn,
            type: existing.type,
          },
        },
      });
    });

    safeRevalidatePath("/notices");

    return NextResponse.json({
      ok: true,
      deletedId: itemId,
      messageBn: "ডিজিটাল লাইব্রেরি আইটেমটি অপসারণ করা হয়েছে।",
    });
  } catch (err) {
    console.error("[Library CMS Delete Error]:", formatSafeDbErrorLog(err));
    return NextResponse.json(
      { ok: false, error: "লাইব্রেরি আইটেম অপসারণ করা যায়নি।" },
      { status: 500 }
    );
  }
}
