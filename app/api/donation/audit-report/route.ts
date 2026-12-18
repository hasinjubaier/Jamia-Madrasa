import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { buildAnnualAuditReportPdf } from "@/lib/donation-pdf";

const TARGET_ALLOCATIONS = [
  {
    fundType: "LILLAH_BOARDING",
    fundLabelEn: "Lillah Boarding (Orphan Meal & Hostel)",
    targetSharePct: 45,
  },
  {
    fundType: "ZAKAT_FITRAH_TAMLIK",
    fundLabelEn: "Zakat & Fitrah Fund (100% Shariah Tamlik)",
    targetSharePct: 27,
  },
  {
    fundType: "MOSQUE_CONSTRUCTION",
    fundLabelEn: "Mosque & Madrasa Construction",
    targetSharePct: 18,
  },
  {
    fundType: "GENERAL_SADAQAH",
    fundLabelEn: "Medical Aid & General Sadaqah Welfare",
    targetSharePct: 10,
  },
] as const;

export async function GET() {
  let verifiedCount = 0;
  let totalVerifiedBdt = 0;
  const statsByFund = new Map<string, { sum: number; count: number }>();

  try {
    const grouped = await prisma.donation.groupBy({
      by: ["fundType"],
      where: { status: "AUTO_VERIFIED" },
      _sum: { amountBdt: true },
      _count: { _all: true },
    });

    for (const row of grouped) {
      const sum = row._sum.amountBdt ?? 0;
      const count = row._count._all ?? 0;
      statsByFund.set(row.fundType, { sum, count });
      verifiedCount += count;
      totalVerifiedBdt += sum;
    }
  } catch (error) {
    console.error("Audit report aggregation fallback:", error);
  }

  const pdfBuffer = buildAnnualAuditReportPdf({
    verifiedCount,
    totalVerifiedBdt,
    byFund: TARGET_ALLOCATIONS.map((item) => {
      const live = statsByFund.get(item.fundType);
      return {
        fundLabelEn: item.fundLabelEn,
        targetSharePct: item.targetSharePct,
        totalBdt: live?.sum ?? 0,
        count: live?.count ?? 0,
      };
    }),
  });

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition":
        'attachment; filename="jamia-madrasa-annual-audit-report-2025-2026.pdf"',
      "Content-Length": String(pdfBuffer.length),
      "Cache-Control": "public, max-age=300",
    },
  });
}
