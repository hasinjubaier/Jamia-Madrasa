import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { buildFatwaPdf } from "@/lib/fatwa-pdf";
import { serializeForDetail } from "@/lib/darul-ifta/serializer";
import { validateFatwaNumber } from "@/lib/validation/darul-ifta";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ fatwaNumber: string }> }
) {
  const { fatwaNumber } = await context.params;
  let decodedFatwa = fatwaNumber;
  try {
    decodedFatwa = decodeURIComponent(fatwaNumber);
  } catch {
    return NextResponse.json({ error: "Fatwa not found" }, { status: 404 });
  }
  const check = validateFatwaNumber(decodedFatwa);

  if (!check.valid) {
    return NextResponse.json({ error: "Fatwa not found" }, { status: 404 });
  }

  try {
    const row = await prisma.fatwa.findFirst({
      where: {
        fatwaNumber: {
          equals: check.normalized,
          mode: "insensitive",
        },
        // Strict Maker-Checker SQL lock: only published fatwas can emit a PDF
        status: "PUBLISHED_WITH_SEAL",
      },
      select: {
        fatwaNumber: true,
        trackingCode: true,
        category: true,
        questionTitleBn: true,
        questionBodyBn: true,
        answerBodyBn: true,
        arabicHawalaRtl: true,
        status: true,
        hijriDateLabel: true,
        publishedAt: true,
        createdAt: true,
      },
    });

    if (!row) {
      return NextResponse.json({ error: "Fatwa not found" }, { status: 404 });
    }

    const dto = serializeForDetail(row);
    if (!dto) {
      return NextResponse.json({ error: "Fatwa not found" }, { status: 404 });
    }

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL?.trim() ||
      process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
      request.nextUrl.origin;

    const verifyUrl = `${baseUrl}/darul-ifta/verify/${encodeURIComponent(
      dto.fatwaNumber
    )}`;
    const pdfBuffer = buildFatwaPdf(dto, verifyUrl);

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="fatwa-${dto.fatwaNumber}.pdf"`,
        "Content-Length": String(pdfBuffer.length),
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Darul Ifta PDF generation error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "Unable to generate verified Fatwa PDF" },
      { status: 500 }
    );
  }
}
