import { NextResponse } from "next/server";
import { findDepartmentContentBySlug } from "@/lib/data/academic-content";
import { buildDepartmentSyllabusPdf } from "@/lib/pdf-generator";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const dept = findDepartmentContentBySlug(slug);

  if (!dept) {
    return NextResponse.json(
      { error: "Department syllabus not found" },
      { status: 404 }
    );
  }

  const pdfBuffer = buildDepartmentSyllabusPdf(dept);
  const filename = `jamia-madrasa-${dept.canonicalSlug}-syllabus.pdf`;

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Content-Length": String(pdfBuffer.length),
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
