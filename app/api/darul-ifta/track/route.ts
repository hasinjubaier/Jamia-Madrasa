import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { serializeForTracker } from "@/lib/darul-ifta/serializer";
import { validateTrackingCode } from "@/lib/validation/darul-ifta";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code") ?? "";
  const validation = validateTrackingCode(code);

  if (!validation.valid) {
    return NextResponse.json(
      { error: validation.error ?? "অবৈধ ট্র্যাকিং কোড।" },
      { status: 400 }
    );
  }

  try {
    const row = await prisma.fatwa.findFirst({
      where: {
        trackingCode: {
          equals: validation.normalized,
          mode: "insensitive",
        },
      },
      // Strict non-leak projection: never select askerPhone, answerBodyBn, or arabicHawalaRtl
      select: {
        fatwaNumber: true,
        trackingCode: true,
        category: true,
        questionTitleBn: true,
        status: true,
        hijriDateLabel: true,
        publishedAt: true,
        createdAt: true,
      },
    });

    if (!row) {
      return NextResponse.json(
        {
          error:
            "প্রদত্ত ট্র্যাকিং কোডের কোনো প্রশ্ন পাওয়া যায়নি। (Tracking code not found)",
        },
        { status: 404 }
      );
    }

    const dto = serializeForTracker({
      ...row,
      questionBodyBn: "",
    });
    return NextResponse.json(dto, { status: 200 });
  } catch (error) {
    console.error("Darul Ifta tracker lookup error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "স্ট্যাটাস যাচাই করতে সাময়িক সমস্যা হচ্ছে।" },
      { status: 503 }
    );
  }
}
