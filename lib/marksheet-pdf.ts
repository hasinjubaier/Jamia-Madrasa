import QRCode from "qrcode";
import { formatVerificationCode } from "@/lib/crypto";
import {
  formatMeritOrdinalEn,
  type AggregatedMarksheet,
} from "@/lib/results/grading";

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

export interface MarksheetPdfData {
  rollNumber: string;
  studentNameEn: string;
  departmentNameEn: string;
  section?: string | null;
  hijriYear: string;
  examTerm: string;
  meritPosition: number | null;
  verificationHash: string;
  verifyUrl: string;
  publishedDateEn: string;
  marksheet: AggregatedMarksheet;
}

/**
 * Generates an official A4 Verified Digital Marksheet PDF with subject table,
 * Qawmi grade summary, scannable vector QR code, and Nazim-e-Talimat seal.
 */
export function buildMarksheetPdf(data: MarksheetPdfData): Buffer {
  const ops: string[] = [];

  // Double Border (Emerald #0B4631 + Gold #C59B38)
  ops.push("0.043 0.275 0.192 RG");
  ops.push("2.5 w");
  ops.push("28 36 539 770 re S");

  ops.push("0.773 0.608 0.220 RG");
  ops.push("1 w");
  ops.push("35 43 525 756 re S");

  // Header Banner
  ops.push("0.973 0.969 0.949 rg");
  ops.push("36 692 523 106 re f");
  ops.push("0.773 0.608 0.220 RG");
  ops.push("0.8 w");
  ops.push("36 692 m 559 692 l S");

  drawText(ops, "F2", 20, "0.043 0.275 0.192", 184, 766, "JAMIA MADRASA");
  drawText(
    ops,
    "F1",
    9.5,
    "0.294 0.333 0.388",
    126,
    748,
    "Traditional Qawmi Islamic Institution | Hathazari, Chattogram, Bangladesh"
  );
  drawText(
    ops,
    "F1",
    9.5,
    "0.043 0.275 0.192",
    180,
    732,
    "Academic Assessment & Examination Record (1448 AH)"
  );

  ops.push("0.043 0.275 0.192 rg");
  ops.push("160 701 275 22 re f");
  drawText(ops, "F2", 10.5, "0.992 0.973 0.910", 202, 708, "OFFICIAL DIGITAL MARKSHEET");

  // Candidate Metadata Box
  ops.push("0.918 0.957 0.937 rg");
  ops.push("52 608 490 68 re f");
  ops.push("0.043 0.275 0.192 RG");
  ops.push("0.8 w");
  ops.push("52 608 490 68 re S");

  drawText(ops, "F2", 10, "0.043 0.275 0.192", 64, 656, `Roll Number: ${data.rollNumber}`);
  drawText(ops, "F2", 10, "0.043 0.275 0.192", 280, 656, `Student Name: ${data.studentNameEn}`);
  drawText(ops, "F1", 9.5, "0.122 0.161 0.216", 64, 638, `Department: ${data.departmentNameEn}`);
  drawText(ops, "F1", 9.5, "0.122 0.161 0.216", 280, 638, `Published: ${data.publishedDateEn}`);
  drawText(
    ops,
    "F1",
    9.5,
    "0.122 0.161 0.216",
    64,
    620,
    `Assessment: First Term Examination (1448 AH)`
  );
  drawText(
    ops,
    "F2",
    9.5,
    "0.043 0.275 0.192",
    280,
    620,
    `Merit Position: ${formatMeritOrdinalEn(data.meritPosition)}`
  );

  // Table Header
  ops.push("0.043 0.275 0.192 rg");
  ops.push("52 570 490 24 re f");
  drawText(ops, "F2", 9.5, "1 1 1", 64, 578, "Subject");
  drawText(ops, "F2", 9.5, "1 1 1", 286, 578, "Full Marks");
  drawText(ops, "F2", 9.5, "1 1 1", 366, 578, "Obtained");
  drawText(ops, "F2", 9.5, "1 1 1", 442, 578, "Qawmi Grade");

  // Subject Rows (ASCII safe labels)
  let rowY = 548;
  data.marksheet.subjects.slice(0, 8).forEach((subj, idx) => {
    if (idx % 2 === 1) {
      ops.push("0.973 0.969 0.949 rg");
      ops.push(`52 ${rowY - 8} 490 24 re f`);
    }
    const safeSubjName =
      subj.subject.replace(/[^\x20-\x7E]/g, "").trim() || `Subject ${idx + 1}`;
    drawText(ops, "F1", 9.5, "0.122 0.161 0.216", 64, rowY, safeSubjName);
    drawText(ops, "F1", 9.5, "0.122 0.161 0.216", 300, rowY, String(subj.max));
    drawText(ops, "F2", 9.5, "0.043 0.275 0.192", 380, rowY, String(subj.obtained));
    drawText(
      ops,
      "F2",
      9.5,
      subj.grade.passed ? "0.043 0.275 0.192" : "0.75 0.1 0.1",
      442,
      rowY,
      `${subj.grade.labelEn} (${subj.grade.code})`
    );
    ops.push("0.898 0.906 0.922 RG");
    ops.push("0.5 w");
    ops.push(`52 ${rowY - 8} m 542 ${rowY - 8} l S`);
    rowY -= 25;
  });

  // Total & Overall Summary Bar
  ops.push("0.992 0.973 0.910 rg");
  ops.push(`52 ${rowY - 14} 490 32 re f`);
  ops.push("0.773 0.608 0.220 RG");
  ops.push("1 w");
  ops.push(`52 ${rowY - 14} 490 32 re S`);

  drawText(
    ops,
    "F2",
    10.5,
    "0.043 0.275 0.192",
    64,
    rowY - 2,
    `Total: ${data.marksheet.totalObtained} / ${data.marksheet.totalMax} (${data.marksheet.percentage.toFixed(1)}%)`
  );
  drawText(
    ops,
    "F2",
    10.5,
    "0.043 0.275 0.192",
    330,
    rowY - 2,
    `Grade: ${data.marksheet.overallGrade.labelEn} (${data.marksheet.overallGrade.code})`
  );

  // Verification Strip & QR Code
  ops.push("0.973 0.969 0.949 rg");
  ops.push("52 178 490 132 re f");
  ops.push("0.773 0.608 0.220 RG");
  ops.push("0.9 w");
  ops.push("52 178 490 132 re S");

  const qr = QRCode.create(data.verifyUrl, { errorCorrectionLevel: "M" });
  const moduleCount = qr.modules.size;
  const qrSizePts = 88;
  const cellSize = qrSizePts / moduleCount;
  const qrOriginX = 70;
  const qrOriginY = 204;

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
  drawText(ops, "F2", 8.5, "0.043 0.275 0.192", 78, 188, "SCAN TO VERIFY");

  const shortCode = formatVerificationCode(data.verificationHash);
  drawText(ops, "F1", 9.5, "0.294 0.333 0.388", 196, 260, "Verification Code:");
  drawText(ops, "F2", 12, "0.043 0.275 0.192", 196, 242, shortCode);
  ops.push("0.918 0.957 0.937 rg");
  ops.push("196 210 136 20 re f");
  drawText(ops, "F2", 9.5, "0.043 0.275 0.192", 206, 216, "STATUS: VERIFIED");

  ops.push("0.043 0.275 0.192 RG");
  ops.push("1.2 w");
  ops.push("416 206 108 74 re S");
  drawText(ops, "F2", 9, "0.043 0.275 0.192", 428, 256, "OFFICIAL SEAL");
  drawText(ops, "F1", 8.5, "0.043 0.275 0.192", 430, 238, "Nazim-e-Talimat");
  drawText(ops, "F1", 8.5, "0.294 0.333 0.388", 434, 222, "Jamia Madrasa");

  drawText(
    ops,
    "F1",
    8.5,
    "0.294 0.333 0.388",
    54,
    72,
    "Verify online: /results/verify/" + data.verificationHash
  );

  return finalizeSinglePagePdf(ops);
}
