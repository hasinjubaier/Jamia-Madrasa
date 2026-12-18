import QRCode from "qrcode";
import type { SerializedFatwaDetailDto } from "@/lib/darul-ifta/serializer";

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

/**
 * Generates an official A4 Verified Fatwa Verification Certificate PDF with QR code
 * and Chief Mufti seal metadata (zero askerPhone / zero draft leakage).
 */
export function buildFatwaPdf(
  fatwa: SerializedFatwaDetailDto,
  verifyUrl: string
): Buffer {
  const ops: string[] = [];

  // Outer Emerald Border + Inner Gold Border
  ops.push("0.043 0.275 0.192 RG");
  ops.push("2.5 w");
  ops.push("28 36 539 770 re S");

  ops.push("0.773 0.608 0.220 RG");
  ops.push("1 w");
  ops.push("35 43 525 756 re S");

  // Header Tint
  ops.push("0.973 0.969 0.949 rg");
  ops.push("36 692 523 106 re f");
  ops.push("0.773 0.608 0.220 RG");
  ops.push("0.8 w");
  ops.push("36 692 m 559 692 l S");

  drawText(ops, "F2", 18, "0.043 0.275 0.192", 122, 766, "DARUL IFTA - JAMIA MADRASA");
  drawText(
    ops,
    "F1",
    9.5,
    "0.294 0.333 0.388",
    130,
    748,
    "Traditional Qawmi Educational Institution • Hathazari, Chattogram"
  );

  // Dark Emerald Verified Fatwa Badge
  ops.push("0.043 0.275 0.192 rg");
  ops.push("120 710 355 24 re f");
  drawText(
    ops,
    "F2",
    10.5,
    "0.992 0.973 0.910",
    144,
    718,
    "OFFICIAL VERIFIED FATWA RECORD • PUBLISHED WITH SEAL"
  );

  // Fatwa Metadata Block
  drawText(ops, "F2", 11, "0.043 0.275 0.192", 54, 662, `Fatwa No: #${fatwa.fatwaNumber}`);
  drawText(
    ops,
    "F1",
    10,
    "0.294 0.333 0.388",
    54,
    644,
    `Category: ${fatwa.categoryEn}`
  );
  drawText(
    ops,
    "F1",
    10,
    "0.294 0.333 0.388",
    54,
    626,
    `Published Date: ${fatwa.gregorianDateEn} (Shawwal/Jumada 1448 AH)`
  );
  drawText(
    ops,
    "F2",
    10,
    "0.043 0.275 0.192",
    54,
    608,
    `Approval Status: VERIFIED & SEALED (Chief Mufti — Darul Ifta)`
  );

  ops.push("0.898 0.906 0.922 RG");
  ops.push("0.8 w");
  ops.push("52 590 m 542 590 l S");

  // Shariah Ruling Verification Summary
  ops.push("0.918 0.957 0.937 rg");
  ops.push("52 465 490 108 re f");
  ops.push("0.043 0.275 0.192 RG");
  ops.push("0.8 w");
  ops.push("52 465 490 108 re S");

  drawText(
    ops,
    "F2",
    10.5,
    "0.043 0.275 0.192",
    66,
    548,
    "SHARIAH AUTHENTICATION SUMMARY (HANAFI FIQH PANEL)"
  );
  drawText(
    ops,
    "F1",
    9.5,
    "0.122 0.161 0.216",
    66,
    528,
    "1. Reviewed and drafted by Darul Ifta Research Faculty (Mufti Sani)."
  );
  drawText(
    ops,
    "F1",
    9.5,
    "0.122 0.161 0.216",
    66,
    510,
    "2. Verified against classical Hanafi sources (Al-Hidayah, Fatawa Hindiyyah, Radd al-Muhtar)."
  );
  drawText(
    ops,
    "F1",
    9.5,
    "0.122 0.161 0.216",
    66,
    492,
    "3. Approved with Chief Mufti Seal. Scan QR below for full Bangla & Arabic RTL ruling."
  );

  // Privacy Note Box (Zero Asker Phone Exposed)
  ops.push("0.992 0.973 0.910 rg");
  ops.push("52 385 490 60 re f");
  ops.push("0.773 0.608 0.220 RG");
  ops.push("0.9 w");
  ops.push("52 385 490 60 re S");

  drawText(
    ops,
    "F2",
    9.5,
    "0.541 0.412 0.106",
    66,
    420,
    "MAKER-CHECKER & PRIVACY COMPLIANCE"
  );
  drawText(
    ops,
    "F1",
    9,
    "0.294 0.333 0.388",
    66,
    402,
    "Questioner contact details are strictly withheld for privacy. Verify authenticity anytime via QR."
  );

  // Bottom QR & Official Seal Box
  ops.push("0.973 0.969 0.949 rg");
  ops.push("52 178 490 132 re f");
  ops.push("0.773 0.608 0.220 RG");
  ops.push("0.9 w");
  ops.push("52 178 490 132 re S");

  const qr = QRCode.create(verifyUrl, { errorCorrectionLevel: "M" });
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

  drawText(ops, "F1", 9.5, "0.294 0.333 0.388", 196, 260, "Verification Code:");
  drawText(ops, "F2", 11.5, "0.043 0.275 0.192", 196, 242, fatwa.verificationCode);
  ops.push("0.918 0.957 0.937 rg");
  ops.push("196 210 165 20 re f");
  drawText(ops, "F2", 9.5, "0.043 0.275 0.192", 206, 216, "STATUS: PUBLISHED_WITH_SEAL");

  ops.push("0.043 0.275 0.192 RG");
  ops.push("1.2 w");
  ops.push("408 206 116 74 re S");
  drawText(ops, "F2", 9, "0.043 0.275 0.192", 422, 256, "OFFICIAL SEAL");
  drawText(ops, "F1", 8.5, "0.043 0.275 0.192", 434, 238, "Chief Mufti");
  drawText(ops, "F1", 8, "0.294 0.333 0.388", 418, 222, "Darul Ifta - Jamia");

  drawText(
    ops,
    "F1",
    8.5,
    "0.294 0.333 0.388",
    54,
    72,
    `Verify online: /darul-ifta/verify/${fatwa.fatwaNumber}`
  );

  return finalizeSinglePagePdf(ops);
}
