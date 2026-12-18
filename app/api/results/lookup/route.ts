import { NextRequest, NextResponse } from "next/server";
import { lookupStudentResultsPortal } from "@/lib/results/lookup";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const roll = searchParams.get("roll") ?? "";
  const department = searchParams.get("department");
  const term = searchParams.get("term");

  try {
    const result = await lookupStudentResultsPortal({
      roll,
      department,
      term,
    });

    if (!result.ok || !result.data) {
      return NextResponse.json(
        { error: result.error ?? "Record not found" },
        { status: result.status }
      );
    }

    return NextResponse.json(result.data, { status: 200 });
  } catch (error) {
    console.error("Results lookup error:", error);
    return NextResponse.json(
      {
        error:
          "ডাটাবেস থেকে ফলাফল অনুসন্ধানে সাময়িক সমস্যা হচ্ছে। (Temporary database error)",
      },
      { status: 503 }
    );
  }
}
