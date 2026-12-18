import { NextResponse } from "next/server";
import { buildOfflineAdmissionFormPdf } from "@/lib/admission-pdf";

export async function GET() {
  const pdfBuffer = buildOfflineAdmissionFormPdf();

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition":
        'attachment; filename="jamia-madrasa-offline-admission-form-1448.pdf"',
      "Content-Length": String(pdfBuffer.length),
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
