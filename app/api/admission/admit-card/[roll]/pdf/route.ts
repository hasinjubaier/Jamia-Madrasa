import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { buildAdmitCardPdf } from "@/lib/admission-pdf";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ roll: string }> }
) {
  const { roll } = await context.params;
  let decodedRoll = roll;
  try {
    decodedRoll = decodeURIComponent(roll);
  } catch {
    return NextResponse.json({ error: "Invalid roll number" }, { status: 400 });
  }
  const normalizedRoll = decodedRoll.trim().toUpperCase();

  if (!normalizedRoll || !/^[A-Z0-9-]{4,32}$/.test(normalizedRoll)) {
    return NextResponse.json({ error: "Invalid roll number" }, { status: 400 });
  }

  try {
    const application = await prisma.admissionApplication.findUnique({
      where: { rollNumber: normalizedRoll },
      select: {
        rollNumber: true,
        hijriSession: true,
        studentNameEn: true,
        guardianName: true,
        residentialType: true,
        verificationHash: true,
        department: {
          select: {
            nameEn: true,
          },
        },
      },
    });

    if (!application) {
      return NextResponse.json(
        { error: "Admit card not found" },
        { status: 404 }
      );
    }

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL?.trim() ||
      process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
      request.nextUrl.origin;

    const pdfBuffer = buildAdmitCardPdf({
      rollNumber: application.rollNumber,
      hijriSession: application.hijriSession,
      studentNameEn: application.studentNameEn,
      guardianName: application.guardianName,
      departmentNameEn: application.department.nameEn,
      residentialType: application.residentialType,
      verificationHash: application.verificationHash,
      verifyUrl: `${baseUrl}/admission/verify/${application.verificationHash}`,
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="admit-card-${application.rollNumber}.pdf"`,
        "Content-Length": String(pdfBuffer.length),
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Admit card PDF error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "Unable to generate admit card PDF at this time" },
      { status: 503 }
    );
  }
}
