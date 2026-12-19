import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { TOP_ADMIN_ROLES } from "@/lib/auth/rbac-rules";
import { requireApiPortalRoles } from "@/lib/portal/auth-guard";
import { validateLibraryCmsPayload } from "@/lib/validation/admin-provisioning";
import { safeRevalidatePath } from "@/lib/cache/public-queries";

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

  const parsed = validateLibraryCmsPayload(body);
  if (!parsed.valid || !parsed.data) {
    return NextResponse.json(
      { ok: false, error: parsed.error ?? "ডিজিটাল লাইব্রেরি তথ্য সঠিক নয়।" },
      { status: 400 }
    );
  }

  const ipAddress =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";

  try {
    const created = await prisma.$transaction(async (tx) => {
      const item = await tx.digitalLibraryItem.create({
        data: {
          type: parsed.data!.type,
          titleBn: parsed.data!.titleBn,
          authorOrSpeaker: parsed.data!.authorOrSpeaker,
          resourceUrl: parsed.data!.resourceUrl,
          metaLabel: parsed.data!.metaLabel,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: "LIBRARY_ITEM_PUBLISHED",
          targetType: "DigitalLibraryItem",
          targetId: item.id,
          ipAddress,
          metadata: {
            type: item.type,
            titleBn: item.titleBn,
          },
        },
      });

      return item;
    });

    safeRevalidatePath("/notices");

    return NextResponse.json(
      {
        ok: true,
        item: {
          id: created.id,
          type: created.type,
          titleBn: created.titleBn,
          authorOrSpeaker: created.authorOrSpeaker,
          resourceUrl: created.resourceUrl,
          metaLabel: created.metaLabel,
          createdAtIso: created.createdAt.toISOString(),
        },
        messageBn: "ডিজিটাল লাইব্রেরি আইটেম সফলভাবে প্রকাশ করা হয়েছে।",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[Library CMS Create Error]:", err);
    return NextResponse.json(
      { ok: false, error: "লাইব্রেরি আইটেম সংরক্ষণ করা যায়নি।" },
      { status: 500 }
    );
  }
}
