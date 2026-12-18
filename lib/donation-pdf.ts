import QRCode from "qrcode";
import { formatVerificationCode } from "@/lib/crypto";
import { amountToWordsBdt, formatBdtNumberEn } from "@/lib/zakat";
import {
  getChannelMeta,
  getFundMeta,
  maskPhonePublic,
} from "@/lib/validation/donation";

function escapePdfText(input: string): string {
  return input
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, " ");
}

function finalizeSinglePagePdf(streamOps: string[]): Buffer {
  const streamContent = streamOps.join("\n");
  const streamLength = Buffer.byteLength(streamContent, "utf8");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    `6 0 obj\n<< /Length ${streamLength} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefStart = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }

  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(pdf, "utf8");
}

function drawText(
  ops: string[],
  font: "F1" | "F2",
  size: number,
  colorRgb: string,
  x: number,
  y: number,
  text: string
) {
  ops.push("BT");
  ops.push(`/${font} ${size} Tf`);
  ops.push(`${colorRgb} rg`);
  ops.push(`${x} ${y} Td`);
  ops.push(`(${escapePdfText(text)}) Tj`);
  ops.push("ET");
}

export interface DonationReceiptPdfData {
  receiptNo: string;
  gatewayTrxId: string;
  donorName: string;
  donorPhone: string;
  fundType: string;
  channel: string;
  amountBdt: number;
  smsReceiptSent: boolean;
  verificationHash: string;
  verifyUrl: string;
  dateLabelEn: string;
}

/**
 * Generates an official double-bordered A4 Verified Donation Receipt PDF
 * containing a real scannable vector QR code and masked donor phone.
 */
export function buildDonationReceiptPdf(data: DonationReceiptPdfData): Buffer {
  const ops: string[] = [];
  const fundMeta = getFundMeta(data.fundType);
  const channelMeta = getChannelMeta(data.channel);
  const words = amountToWordsBdt(data.amountBdt);
  const formattedAmt = formatBdtNumberEn(data.amountBdt);
  const maskedPhone = maskPhonePublic(data.donorPhone);

  // Double Border
  ops.push("0.043 0.275 0.192 RG");
  ops.push("2.5 w");
  ops.push("28 36 539 770 re S");

  ops.push("0.773 0.608 0.220 RG");
  ops.push("1 w");
  ops.push("35 43 525 756 re S");

  // Header
  ops.push("0.973 0.969 0.949 rg");
  ops.push("36 688 523 110 re f");
  ops.push("0.773 0.608 0.220 RG");
  ops.push("0.8 w");
  ops.push("36 688 m 559 688 l S");

  drawText(ops, "F2", 20, "0.043 0.275 0.192", 184, 764, "JAMIA MADRASA");
  drawText(
    ops,
    "F1",
    9.5,
    "0.294 0.333 0.388",
    126,
    746,
    "Traditional Qawmi Islamic Institution | Hathazari, Chattogram, Bangladesh"
  );
  drawText(
    ops,
    "F1",
    9.5,
    "0.043 0.275 0.192",
    176,
    730,
    "Academic Session: Shawwal 1448 AH (1448 Hijri)"
  );

  ops.push("0.043 0.275 0.192 rg");
  ops.push("160 698 275 22 re f");
  drawText(ops, "F2", 10.5, "0.992 0.973 0.910", 202, 705, "OFFICIAL DONATION RECEIPT");

  // Prominent Gold Amount Box
  ops.push("0.992 0.973 0.910 rg");
  ops.push("54 612 486 58 re f");
  ops.push("0.773 0.608 0.220 RG");
  ops.push("1.2 w");
  ops.push("54 612 486 58 re S");

  drawText(
    ops,
    "F2",
    16,
    "0.043 0.275 0.192",
    140,
    644,
    `BDT ${formattedAmt}.00  —  ${words.en}`
  );
  drawText(
    ops,
    "F1",
    9.5,
    "0.541 0.412 0.106",
    175,
    624,
    "SHARIAH-COMPLIANT VERIFIED CONTRIBUTION"
  );

  // Ledger Details Table
  const rows: [string, string][] = [
    ["Receipt No:", data.receiptNo],
    ["Gateway TrxID:", data.gatewayTrxId],
    ["Donor Name:", data.donorName],
    ["Shariah Fund Category:", fundMeta.titleEn],
    ["Payment Method:", channelMeta.verifiedBadgeText],
    ["Date & Time:", data.dateLabelEn],
    ["Verification Status:", "AUTO-VERIFIED"],
    [
      "SMS Confirmation:",
      data.smsReceiptSent
        ? `Sent to ${maskedPhone}`
        : `Not requested (${maskedPhone})`,
    ],
  ];

  let y = 576;
  for (const [label, value] of rows) {
    drawText(ops, "F2", 10, "0.294 0.333 0.388", 56, y, label);
    drawText(ops, "F1", 10.5, "0.122 0.161 0.216", 220, y, value);
    ops.push("0.898 0.906 0.922 RG");
    ops.push("0.6 w");
    ops.push(`56 ${y - 9} m 538 ${y - 9} l S`);
    y -= 30;
  }

  // Verification & QR Strip
  ops.push("0.973 0.969 0.949 rg");
  ops.push("54 190 486 138 re f");
  ops.push("0.773 0.608 0.220 RG");
  ops.push("0.9 w");
  ops.push("54 190 486 138 re S");

  const qr = QRCode.create(data.verifyUrl, { errorCorrectionLevel: "M" });
  const moduleCount = qr.modules.size;
  const qrSizePts = 92;
  const cellSize = qrSizePts / moduleCount;
  const qrOriginX = 72;
  const qrOriginY = 216;

  ops.push("1 1 1 rg");
  ops.push(`${qrOriginX - 4} ${qrOriginY - 4} ${qrSizePts + 8} ${qrSizePts + 8} re f`);
  ops.push("0.043 0.275 0.192 rg");

  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (qr.modules.get(row, col)) {
        const px = (qrOriginX + col * cellSize).toFixed(2);
        const py = (qrOriginY + (moduleCount - 1 - row) * cellSize).toFixed(2);
        const cw = cellSize.toFixed(2);
        ops.push(`${px} ${py} ${cw} ${cw} re f`);
      }
    }
  }
  drawText(ops, "F2", 8.5, "0.043 0.275 0.192", 82, 200, "SCAN TO VERIFY");

  const shortCode = formatVerificationCode(data.verificationHash);
  drawText(ops, "F1", 9.5, "0.294 0.333 0.388", 204, 278, "Verification Code:");
  drawText(ops, "F2", 12, "0.043 0.275 0.192", 204, 260, shortCode);
  ops.push("0.918 0.957 0.937 rg");
  ops.push("204 228 134 20 re f");
  drawText(ops, "F2", 9.5, "0.043 0.275 0.192", 214, 234, "STATUS: VERIFIED");

  ops.push("0.043 0.275 0.192 RG");
  ops.push("1.2 w");
  ops.push("416 222 108 74 re S");
  drawText(ops, "F2", 9, "0.043 0.275 0.192", 428, 272, "OFFICIAL SEAL");
  drawText(ops, "F1", 8.5, "0.043 0.275 0.192", 430, 254, "Accounts Dept.");
  drawText(ops, "F1", 8.5, "0.294 0.333 0.388", 434, 238, "Jamia Madrasa");

  // Dua & Verification Note
  drawText(
    ops,
    "F2",
    10.5,
    "0.043 0.275 0.192",
    118,
    134,
    "May Allah accept your donation and grant you the best reward. Ameen."
  );
  drawText(
    ops,
    "F1",
    8.5,
    "0.294 0.333 0.388",
    60,
    72,
    "Verify online: /donation/verify/" + data.verificationHash
  );

  return finalizeSinglePagePdf(ops);
}

export interface AuditReportPdfInput {
  verifiedCount: number;
  totalVerifiedBdt: number;
  byFund: {
    fundLabelEn: string;
    totalBdt: number;
    count: number;
    targetSharePct: number;
  }[];
}

/**
 * Generates the Annual Financial Transparency Audit Report PDF.
 */
export function buildAnnualAuditReportPdf(data: AuditReportPdfInput): Buffer {
  const ops: string[] = [];

  ops.push("0.043 0.275 0.192 rg");
  ops.push("0 732 595 110 re f");
  ops.push("0.773 0.608 0.220 rg");
  ops.push("0 728 595 4 re f");

  drawText(ops, "F2", 18, "1 1 1", 40, 796, "JAMIA MADRASA (BANGLADESH)");
  drawText(
    ops,
    "F1",
    10,
    "0.992 0.973 0.910",
    40,
    776,
    "Annual Shariah-Compliant Financial Transparency & Audit Summary (FY 2025-2026)"
  );
  drawText(
    ops,
    "F2",
    11,
    "0.957 0.878 0.639",
    40,
    750,
    "SHARIAH-SEPARATED FUND ALLOCATION REPORT"
  );

  ops.push("0.973 0.969 0.949 rg");
  ops.push("40 622 515 84 re f");
  ops.push("0.898 0.906 0.922 RG");
  ops.push("1 w");
  ops.push("40 622 515 84 re S");

  drawText(
    ops,
    "F2",
    11,
    "0.043 0.275 0.192",
    54,
    682,
    `Live Verified Online Receipts Recorded: ${data.verifiedCount} | Total Verified: BDT ${formatBdtNumberEn(data.totalVerifiedBdt)}`
  );
  drawText(
    ops,
    "F1",
    9.5,
    "0.294 0.333 0.388",
    54,
    662,
    "Strict Shariah Fund Separation: Zakat/Fitrah (Tamlik) funds are never commingled with"
  );
  drawText(
    ops,
    "F1",
    9.5,
    "0.294 0.333 0.388",
    54,
    646,
    "Mosque Construction, General Administration, or General Sadaqah accounts."
  );

  drawText(
    ops,
    "F2",
    12,
    "0.043 0.275 0.192",
    40,
    588,
    "AUDITED FUND ALLOCATION & LIVE LEDGER BREAKDOWN"
  );
  ops.push("0.773 0.608 0.220 RG");
  ops.push("40 580 m 555 580 l S");

  let y = 552;
  for (const row of data.byFund) {
    ops.push("0.992 0.973 0.910 rg");
    ops.push(`40 ${y - 44} 515 56 re f`);
    ops.push("0.898 0.906 0.922 RG");
    ops.push(`40 ${y - 44} 515 56 re S`);

    drawText(ops, "F2", 11, "0.043 0.275 0.192", 54, y - 4, row.fundLabelEn);
    drawText(
      ops,
      "F1",
      10,
      "0.122 0.161 0.216",
      54,
      y - 24,
      `FY 2025-26 Audited Allocation Share: ${row.targetSharePct}%   |   Live Verified Receipts: ${row.count}   |   BDT ${formatBdtNumberEn(row.totalBdt)}`
    );

    y -= 74;
  }

  ops.push("0.043 0.275 0.192 rg");
  ops.push("0 0 595 44 re f");
  drawText(
    ops,
    "F1",
    8.5,
    "1 1 1",
    40,
    18,
    "Jamia Madrasa Accounts & Shariah Audit Committee | Hathazari, Chattogram | info@jamiamadrasa.edu.bd"
  );

  return finalizeSinglePagePdf(ops);
}
