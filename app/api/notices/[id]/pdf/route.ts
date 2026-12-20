import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { buildNoticePdf } from "@/lib/notice-library-pdf";
import {
  NOTICE_CATEGORIES,
  resolveNoticeCategoryFilter,
} from "@/lib/notices/queries";

const SAFE_CUID_REGEX = /^[A-Za-z0-9_-]{4,64}$/;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let decodedId = id;
  try {
    decodedId = decodeURIComponent(id);
  } catch {
    return NextResponse.json({ error: "Notice not found" }, { status: 404 });
  }
  const cleanId = decodedId.trim();

  if (!SAFE_CUID_REGEX.test(cleanId)) {
    return NextResponse.json({ error: "Notice not found" }, { status: 404 });
  }

  try {
    const notice = await prisma.notice.findUnique({
      where: { id: cleanId },
      select: {
        id: true,
        titleBn: true,
        summaryBn: true,
        category: true,
        isPinned: true,
        publishedAt: true,
      },
    });

    if (!notice) {
      return NextResponse.json({ error: "Notice not found" }, { status: 404 });
    }

    const catKey = resolveNoticeCategoryFilter(notice.category);
    const catMeta =
      NOTICE_CATEGORIES.find((c) => c.key === catKey) ?? NOTICE_CATEGORIES[4];

    const publishedDateEn = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(notice.publishedAt);

    const pdfBuffer = buildNoticePdf({
      id: notice.id,
      titleBn: notice.titleBn,
      summaryBn: notice.summaryBn,
      categoryLabelEn: catMeta.labelEn,
      publishedDateEn,
      isPinned: notice.isPinned,
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="notice-${notice.id}.pdf"`,
        "Content-Length": String(pdfBuffer.length),
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Notice PDF generation error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "Unable to generate notice PDF" },
      { status: 500 }
    );
  }
}
