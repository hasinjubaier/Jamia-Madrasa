import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { buildMarksheetPdf } from "@/lib/marksheet-pdf";
import { aggregateMarksheet, type SubjectScoreInput } from "@/lib/results/grading";
import { validateVerificationHash } from "@/lib/validation/results";

function parseSubjects(raw: unknown): SubjectScoreInput[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const rec = (item ?? {}) as Record<string, unknown>;
    return {
      subject: String(rec.subject ?? "Subject"),
      obtained: Number(rec.obtained ?? 0),
      max: Number(rec.max ?? 100),
    };
  });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ hash: string }> }
) {
  const { hash } = await context.params;
  let decodedHash = hash;
  try {
    decodedHash = decodeURIComponent(hash);
  } catch {
    return NextResponse.json({ error: "Marksheet not found" }, { status: 404 });
  }
  const cleanHash = validateVerificationHash(decodedHash);

  if (!cleanHash) {
    return NextResponse.json(
      { error: "Marksheet not found" },
      { status: 404 }
    );
  }

  try {
    const examResult = await prisma.examResult.findUnique({
      where: { verificationHash: cleanHash },
      select: {
        hijriYear: true,
        examTerm: true,
        subjectScores: true,
        meritPosition: true,
        verificationHash: true,
        publishedAt: true,
        student: {
          select: {
            rollNumber: true,
            nameEn: true,
            section: true,
            department: {
              select: {
                nameEn: true,
              },
            },
          },
        },
      },
    });

    if (!examResult) {
      return NextResponse.json(
        { error: "Marksheet not found" },
        { status: 404 }
      );
    }

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL?.trim() ||
      process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
      request.nextUrl.origin;

    const publishedDateEn = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      dateStyle: "medium",
    }).format(examResult.publishedAt);

    const marksheet = aggregateMarksheet(
      parseSubjects(examResult.subjectScores)
    );

    const pdfBuffer = buildMarksheetPdf({
      rollNumber: examResult.student.rollNumber,
      studentNameEn: examResult.student.nameEn,
      departmentNameEn: examResult.student.department.nameEn,
      section: examResult.student.section,
      hijriYear: examResult.hijriYear,
      examTerm: examResult.examTerm,
      meritPosition: examResult.meritPosition,
      verificationHash: examResult.verificationHash,
      verifyUrl: `${baseUrl}/results/verify/${examResult.verificationHash}`,
      publishedDateEn,
      marksheet,
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="marksheet-${examResult.student.rollNumber}.pdf"`,
        "Content-Length": String(pdfBuffer.length),
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Marksheet PDF generation error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "Unable to generate marksheet PDF" },
      { status: 503 }
    );
  }
}
