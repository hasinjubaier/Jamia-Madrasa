import { NextRequest, NextResponse } from "next/server";
import { formatSafeDbErrorLog } from "@/lib/prisma";
import { searchPublishedFatwas } from "@/lib/darul-ifta/search";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const query = searchParams.get("q") ?? searchParams.get("query") ?? "";
  const category = searchParams.get("category") ?? "";
  const page = searchParams.get("page") ?? "1";
  const limit = searchParams.get("limit") ?? "10";

  try {
    const result = await searchPublishedFatwas({
      query,
      category,
      page,
      limit,
    });
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Darul Ifta pg_trgm search error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      {
        error:
          "ফতোয়া অনুসন্ধানে সাময়িক সমস্যা হচ্ছে। (Temporary search error)",
      },
      { status: 503 }
    );
  }
}
