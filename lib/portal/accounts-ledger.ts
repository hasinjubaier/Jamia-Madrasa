import {
  FUND_OPTIONS,
  getChannelMeta,
  getFundMeta,
  maskPhonePublic,
  type ShariahFundType,
} from "@/lib/validation/donation";

export interface RawDonationLedgerInput {
  id: string;
  receiptNo: string;
  fundType: string;
  amountBdt: number;
  donorName: string;
  donorPhone: string;
  channel: string;
  gatewayTrxId: string | null;
  status: string;
  createdAt: Date | string;
}

export interface RawKhorakiLedgerInput {
  id: string;
  receiptNo: string;
  studentId: string;
  billingMonth: string;
  amountBdt: number;
  channel: string;
  gatewayTrxId: string | null;
  status: string;
  createdAt: Date | string;
  student?: {
    rollNumber: string;
    nameBn: string;
    nameEn?: string;
    guardian?: {
      phone?: string;
    } | null;
  } | null;
}

export interface ShariahFundTotals {
  lillahBoardingBdt: number;
  zakatTamlikBdt: number;
  mosqueConstructionBdt: number;
  generalSadaqahBdt: number;
  totalVerifiedDonationsBdt: number;
  byFundCounts: Record<ShariahFundType, number>;
  unverifiedExcludedCount: number;
  khorakiCollectedBdt: number;
  khorakiVerifiedCount: number;
  paidStudentCount: number;
  totalStudentsCount: number;
  khorakiCollectionRatePct: number;
}

export interface UnifiedLedgerRowDto {
  id: string;
  entryType: "DONATION" | "KHORAKI";
  receiptNo: string;
  partyNameBn: string;
  fundKey: ShariahFundType | "STUDENT_KHORAKI";
  fundLabelBn: string;
  fundBadgeClasses: string;
  channel: string;
  channelLabelEn: string;
  amountBdt: number;
  status: string;
  statusLabelEn: string;
  isVerified: boolean;
  pdfUrl: string | null;
  billingMonth?: string;
  createdAtIso: string;
}

const FUND_BADGE_MAP: Record<ShariahFundType | "STUDENT_KHORAKI", string> = {
  LILLAH_BOARDING: "bg-[#EAF4EF] text-[#0B4631] border border-[#0B4631]/20",
  ZAKAT_FITRAH_TAMLIK: "bg-[#FDF8E8] text-[#8A691B] border border-[#C59B38]/40",
  MOSQUE_CONSTRUCTION: "bg-sky-50 text-sky-800 border border-sky-200",
  GENERAL_SADAQAH: "bg-slate-100 text-slate-700 border border-slate-200",
  STUDENT_KHORAKI: "bg-indigo-50 text-indigo-800 border border-indigo-200",
};

/**
 * Computes strictly segregated Shariah fund totals:
 * - Only AUTO_VERIFIED donations are counted in each FundType total.
 * - Zakat Tamlik, Lillah Boarding, Mosque Construction, General Sadaqah, and
 *   Student Khoraki are never commingled.
 */
export function segregateShariahDonations(
  donations: RawDonationLedgerInput[],
  khorakiPayments: RawKhorakiLedgerInput[],
  totalActiveStudentsCount: number
): ShariahFundTotals {
  let lillahBoardingBdt = 0;
  let zakatTamlikBdt = 0;
  let mosqueConstructionBdt = 0;
  let generalSadaqahBdt = 0;
  let unverifiedExcludedCount = 0;

  const byFundCounts: Record<ShariahFundType, number> = {
    LILLAH_BOARDING: 0,
    ZAKAT_FITRAH_TAMLIK: 0,
    MOSQUE_CONSTRUCTION: 0,
    GENERAL_SADAQAH: 0,
  };

  for (const don of donations) {
    if (don.status !== "AUTO_VERIFIED") {
      unverifiedExcludedCount += 1;
      continue;
    }
    const amt = Math.max(0, Number(don.amountBdt) || 0);
    switch (don.fundType) {
      case "LILLAH_BOARDING":
        lillahBoardingBdt += amt;
        byFundCounts.LILLAH_BOARDING += 1;
        break;
      case "ZAKAT_FITRAH_TAMLIK":
        zakatTamlikBdt += amt;
        byFundCounts.ZAKAT_FITRAH_TAMLIK += 1;
        break;
      case "MOSQUE_CONSTRUCTION":
        mosqueConstructionBdt += amt;
        byFundCounts.MOSQUE_CONSTRUCTION += 1;
        break;
      case "GENERAL_SADAQAH":
        generalSadaqahBdt += amt;
        byFundCounts.GENERAL_SADAQAH += 1;
        break;
    }
  }

  let khorakiCollectedBdt = 0;
  let khorakiVerifiedCount = 0;
  const paidStudentIds = new Set<string>();

  for (const kp of khorakiPayments) {
    if (kp.status !== "AUTO_VERIFIED") continue;
    khorakiCollectedBdt += Math.max(0, Number(kp.amountBdt) || 0);
    khorakiVerifiedCount += 1;
    if (kp.studentId) paidStudentIds.add(kp.studentId);
  }

  const safeTotalStudents = Math.max(0, Number(totalActiveStudentsCount) || 0);
  const paidStudentCount =
    safeTotalStudents > 0
      ? Math.min(safeTotalStudents, paidStudentIds.size)
      : paidStudentIds.size;
  const khorakiCollectionRatePct =
    safeTotalStudents > 0
      ? Number(((paidStudentCount / safeTotalStudents) * 100).toFixed(1))
      : 0;

  return {
    lillahBoardingBdt,
    zakatTamlikBdt,
    mosqueConstructionBdt,
    generalSadaqahBdt,
    totalVerifiedDonationsBdt:
      lillahBoardingBdt +
      zakatTamlikBdt +
      mosqueConstructionBdt +
      generalSadaqahBdt,
    byFundCounts,
    unverifiedExcludedCount,
    khorakiCollectedBdt,
    khorakiVerifiedCount,
    paidStudentCount,
    totalStudentsCount: safeTotalStudents,
    khorakiCollectionRatePct,
  };
}

export function buildUnifiedLedgerRows(
  donations: RawDonationLedgerInput[],
  khorakiPayments: RawKhorakiLedgerInput[]
): UnifiedLedgerRowDto[] {
  const rows: UnifiedLedgerRowDto[] = [];

  for (const don of donations) {
    const validFund = FUND_OPTIONS.some((f) => f.type === don.fundType)
      ? (don.fundType as ShariahFundType)
      : "GENERAL_SADAQAH";
    const fundMeta = getFundMeta(validFund);
    const channelMeta = getChannelMeta(don.channel);
    const isVerified = don.status === "AUTO_VERIFIED";
    const receiptRef = don.gatewayTrxId || don.receiptNo;
    const maskedPhone = maskPhonePublic(don.donorPhone);

    rows.push({
      id: String(don.id),
      entryType: "DONATION",
      receiptNo: String(don.receiptNo),
      partyNameBn: `${String(don.donorName)} (${maskedPhone})`,
      fundKey: validFund,
      fundLabelBn: fundMeta.titleBn.split("—")[0]?.trim() || fundMeta.titleBn,
      fundBadgeClasses: FUND_BADGE_MAP[validFund],
      channel: String(don.channel),
      channelLabelEn:
        don.channel === "BANK_TRANSFER"
          ? "Bank Transfer"
          : don.channel === "CASH_OFFICE"
            ? "Cash Office"
            : channelMeta.labelEn.split("(")[0]?.trim() || don.channel,
      amountBdt: Number(don.amountBdt),
      status: String(don.status),
      statusLabelEn: isVerified ? "Auto-Verified ✓" : String(don.status),
      isVerified,
      pdfUrl:
        isVerified && don.gatewayTrxId
          ? `/api/donation/receipt/${encodeURIComponent(receiptRef)}/pdf`
          : null,
      createdAtIso: new Date(don.createdAt).toISOString(),
    });
  }

  for (const kp of khorakiPayments) {
    const channelMeta = getChannelMeta(kp.channel);
    const isVerified = kp.status === "AUTO_VERIFIED";
    const studentName = kp.student?.nameBn ?? "শিক্ষার্থী";
    const roll = kp.student?.rollNumber ? `রোল: ${kp.student.rollNumber}` : "";

    rows.push({
      id: String(kp.id),
      entryType: "KHORAKI",
      receiptNo: String(kp.receiptNo),
      partyNameBn: roll ? `${studentName} (${roll})` : studentName,
      fundKey: "STUDENT_KHORAKI",
      fundLabelBn: "ছাত্র খোরাকি তহবিল",
      fundBadgeClasses: FUND_BADGE_MAP.STUDENT_KHORAKI,
      channel: String(kp.channel),
      channelLabelEn:
        kp.channel === "CASH_OFFICE"
          ? "Cash Office"
          : kp.channel === "BANK_TRANSFER"
            ? "Bank Transfer"
            : channelMeta.labelEn.split("(")[0]?.trim() || kp.channel,
      amountBdt: Number(kp.amountBdt),
      status: String(kp.status),
      statusLabelEn: isVerified ? "Auto-Verified ✓" : String(kp.status),
      isVerified,
      pdfUrl: isVerified
        ? `/api/portal/admin/khoraki/${encodeURIComponent(kp.id)}/pdf`
        : null,
      billingMonth: String(kp.billingMonth),
      createdAtIso: new Date(kp.createdAt).toISOString(),
    });
  }

  rows.sort(
    (a, b) =>
      new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime()
  );

  return rows;
}
