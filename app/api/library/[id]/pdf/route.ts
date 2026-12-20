import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { extractFileSizeLabel } from "@/lib/library/media";
import { buildKitabCoverPdf } from "@/lib/notice-library-pdf";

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
    return NextResponse.json(
      { error: "Library PDF not found" },
      { status: 404 }
    );
  }
  const cleanId = decodedId.trim();

  if (!SAFE_CUID_REGEX.test(cleanId)) {
    return NextResponse.json(
      { error: "Library PDF not found" },
      { status: 404 }
    );
  }

  try {
    const item = await prisma.digitalLibraryItem.findUnique({
      where: { id: cleanId },
      select: {
        id: true,
        type: true,
        titleBn: true,
        authorOrSpeaker: true,
        metaLabel: true,
      },
    });

    // Reject unknown IDs and non-PDF YouTube items strictly with 404
    if (!item || item.type !== "KITAB_PDF") {
      return NextResponse.json(
        { error: "Library PDF not found" },
        { status: 404 }
      );
    }

    const pdfBuffer = buildKitabCoverPdf({
      id: item.id,
      titleBn: item.titleBn,
      authorOrSpeaker: item.authorOrSpeaker,
      fileSizeLabel: extractFileSizeLabel(item.metaLabel),
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="kitab-${item.id}.pdf"`,
        "Content-Length": String(pdfBuffer.length),
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Library PDF generation error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "Unable to generate kitab PDF" },
      { status: 500 }
    );
  }
}
