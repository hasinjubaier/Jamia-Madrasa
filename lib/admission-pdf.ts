import QRCode from "qrcode";
import { formatVerificationCode } from "@/lib/crypto";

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
 * Generates an official A4 Offline Admission Form PDF (Shawwal 1448 AH).
 */
export function buildOfflineAdmissionFormPdf(): Buffer {
  const ops: string[] = [];

  // Deep Emerald Header
  ops.push("0.043 0.275 0.192 rg");
  ops.push("0 742 595 100 re f");
  ops.push("0.773 0.608 0.220 rg");
  ops.push("0 738 595 4 re f");

  drawText(ops, "F2", 18, "1 1 1", 36, 804, "JAMIA MADRASA (BANGLADESH)");
  drawText(
    ops,
    "F1",
    10,
    "0.992 0.973 0.910",
    36,
    786,
    "Traditional Qawmi Islamic Institution | Hathazari, Chattogram | Helpline: +880 1712-345678"
  );
  drawText(
    ops,
    "F2",
    12,
    "0.957 0.878 0.639",
    36,
    758,
    "OFFLINE ADMISSION APPLICATION FORM — SHAWWAL 1448 AH"
  );

  // Passport Photo Box (Top Right below header)
  ops.push("0.973 0.969 0.949 rg");
  ops.push("468 626 92 98 re f");
  ops.push("0.043 0.275 0.192 RG");
  ops.push("1 w");
  ops.push("468 626 92 98 re S");
  drawText(ops, "F1", 8.5, "0.294 0.333 0.388", 482, 678, "Attach 2 Copies");
  drawText(ops, "F1", 8.5, "0.294 0.333 0.388", 484, 665, "Passport Photo");

  // Office Use Box
  ops.push("0.918 0.957 0.937 rg");
  ops.push("36 664 416 60 re f");
  ops.push("0.043 0.275 0.192 RG");
  ops.push("0.8 w");
  ops.push("36 664 416 60 re S");
  drawText(ops, "F2", 9.5, "0.043 0.275 0.192", 48, 706, "FOR OFFICE USE ONLY");
  drawText(
    ops,
    "F1",
    9.5,
    "0.122 0.161 0.216",
    48,
    684,
    "Admission Roll No: JM-1448-_________     Submission Date: ____ / ____ / 2026"
  );

  // Section 1: Student Info
  drawText(ops, "F2", 11, "0.043 0.275 0.192", 36, 636, "1. STUDENT INFORMATION");
  ops.push("0.773 0.608 0.220 RG");
  ops.push("1 w");
  ops.push("36 628 m 452 628 l S");

  const studentFields: [string, number][] = [
    ["Student Full Name (Bangla):  _____________________________________________________", 602],
    ["Student Full Name (English): _____________________________________________________", 576],
    ["Date of Birth (DD/MM/YYYY):  ____ / ____ / ________    Blood Group: _____________", 550],
    ["17-Digit Birth Reg / NID No: _____________________________________________________", 524],
    ["Previous Madrasa (if any):   _____________________________________________________", 498],
  ];
  for (const [label, y] of studentFields) {
    drawText(ops, "F1", 10, "0.122 0.161 0.216", 36, y, label);
  }

  // Department & Residential Checkboxes
  drawText(
    ops,
    "F2",
    10,
    "0.043 0.275 0.192",
    36,
    468,
    "Desired Department (Tick one):"
  );
  drawText(
    ops,
    "F1",
    9.5,
    "0.122 0.161 0.216",
    36,
    448,
    "[ ] Noorani & Maktab    [ ] Hifzul Quran    [ ] Kitabkhana & Dawra    [ ] Takhassus / Ifta"
  );

  drawText(
    ops,
    "F2",
    10,
    "0.043 0.275 0.192",
    36,
    420,
    "Residential Preference (Tick one):"
  );
  drawText(
    ops,
    "F1",
    9.5,
    "0.122 0.161 0.216",
    36,
    400,
    "[ ] Abashik Boarding (Residential Hostel)      [ ] Onabashik Day Scholar"
  );

  // Section 2: Guardian Info
  drawText(ops, "F2", 11, "0.043 0.275 0.192", 36, 366, "2. GUARDIAN & CONTACT INFORMATION");
  ops.push("0.773 0.608 0.220 RG");
  ops.push("36 358 m 559 358 l S");

  const guardianFields: [string, number][] = [
    ["Guardian Full Name: ______________________________________________________________", 334],
    ["Relation to Student: [ ] Father   [ ] Mother   [ ] Local Guardian: ______________", 308],
    ["Guardian Mobile (+880): ________________________   Emergency No: _________________", 282],
    ["Present Address (Village/Area, Thana, District): _________________________________", 256],
    ["__________________________________________________________________________________", 234],
  ];
  for (const [label, y] of guardianFields) {
    drawText(ops, "F1", 10, "0.122 0.161 0.216", 36, y, label);
  }

  // Section 3: Required Attachments & Declaration
  ops.push("0.973 0.969 0.949 rg");
  ops.push("36 126 523 88 re f");
  ops.push("0.898 0.906 0.922 RG");
  ops.push("0.8 w");
  ops.push("36 126 523 88 re S");

  drawText(ops, "F2", 10, "0.043 0.275 0.192", 48, 194, "3. REQUIRED ATTACHMENTS & DECLARATION");
  drawText(
    ops,
    "F1",
    9,
    "0.294 0.333 0.388",
    48,
    176,
    "Attach: (1) 17-Digit Birth Reg Copy, (2) 2 Passport Photos, (3) Guardian NID Copy, (4) Transfer Cert."
  );
  drawText(
    ops,
    "F1",
    9,
    "0.122 0.161 0.216",
    48,
    158,
    "Declaration: I hereby affirm that all information above is true and that the student will abide by"
  );
  drawText(
    ops,
    "F1",
    9,
    "0.122 0.161 0.216",
    48,
    144,
    "all Shariah, discipline, and academic regulations of Jamia Madrasa."
  );

  // Signature Row
  drawText(ops, "F1", 9.5, "0.122 0.161 0.216", 36, 78, "_____________________________");
  drawText(ops, "F1", 9.5, "0.122 0.161 0.216", 48, 64, "Guardian Signature & Date");

  drawText(ops, "F1", 9.5, "0.122 0.161 0.216", 386, 78, "_____________________________");
  drawText(ops, "F1", 9.5, "0.122 0.161 0.216", 392, 64, "Nazim-e-Talimat Approval");

  // Footer
  ops.push("0.043 0.275 0.192 rg");
  ops.push("0 0 595 40 re f");
  drawText(
    ops,
    "F1",
    8.5,
    "1 1 1",
    36,
    16,
    "Submit completed form at Madrasa Admission Office (Sat-Thu, 8:00 AM - 5:00 PM) | admission@jamiamadrasa.edu.bd"
  );

  return finalizeSinglePagePdf(ops);
}

export interface AdmitCardPdfData {
  rollNumber: string;
  hijriSession: string;
  studentNameEn: string;
  guardianName: string;
  departmentNameEn: string;
  residentialType: "ABASHIK_BOARDING" | "ONABASHIK_DAY";
  verificationHash: string;
  verifyUrl: string;
}

/**
 * Generates an official double-bordered A4 Verified Admit Card PDF
 * containing a real scannable vector QR code and zero minor PII.
 */
export function buildAdmitCardPdf(data: AdmitCardPdfData): Buffer {
  const ops: string[] = [];

  // Outer Double Border (Emerald #0B4631 + Inner Gold #C59B38)
  ops.push("0.043 0.275 0.192 RG");
  ops.push("2.5 w");
  ops.push("28 36 539 770 re S");

  ops.push("0.773 0.608 0.220 RG");
  ops.push("1 w");
  ops.push("35 43 525 756 re S");

  // Header Banner Strip inside frame
  ops.push("0.973 0.969 0.949 rg");
  ops.push("36 690 523 108 re f");
  ops.push("0.773 0.608 0.220 RG");
  ops.push("0.8 w");
  ops.push("36 690 m 559 690 l S");

  drawText(ops, "F2", 20, "0.043 0.275 0.192", 160, 764, "JAMIA MADRASA");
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

  // Dark Emerald Pill Title
  ops.push("0.043 0.275 0.192 rg");
  ops.push("172 699 250 22 re f");
  drawText(ops, "F2", 11, "0.992 0.973 0.910", 214, 706, "ADMISSION ADMIT CARD");

  // Candidate Photo Box (Top Right)
  ops.push("0.973 0.969 0.949 rg");
  ops.push("448 548 92 114 re f");
  ops.push("0.043 0.275 0.192 RG");
  ops.push("1.2 w");
  ops.push("448 548 92 114 re S");
  drawText(ops, "F1", 8.5, "0.294 0.333 0.388", 464, 608, "Candidate");
  drawText(ops, "F1", 8.5, "0.294 0.333 0.388", 470, 594, "Photo");
  drawText(ops, "F1", 8, "0.294 0.333 0.388", 464, 535, "Student Photo");

  // Roll Number Pill Badge
  drawText(ops, "F2", 10.5, "0.294 0.333 0.388", 54, 646, "Roll Number:");
  ops.push("0.043 0.275 0.192 rg");
  ops.push("198 639 124 22 re f");
  drawText(ops, "F2", 11.5, "1 1 1", 214, 645, data.rollNumber);

  // Candidate Details Table (PII-free)
  const residentialLabel =
    data.residentialType === "ABASHIK_BOARDING"
      ? "Abashik Boarding (Residential)"
      : "Onabashik Day Scholar";

  const rows: [string, string][] = [
    ["Student Name:", data.studentNameEn],
    ["Guardian's Name:", data.guardianName],
    ["Department:", data.departmentNameEn],
    ["Residential Type:", residentialLabel],
    ["Exam Date & Time:", "15 Shawwal 1448 AH, 8:30 AM"],
    ["Exam Venue:", "Main Campus, Hathazari, Chattogram"],
  ];

  let y = 610;
  for (const [label, value] of rows) {
    drawText(ops, "F2", 10, "0.294 0.333 0.388", 54, y, label);
    drawText(ops, "F1", 10.5, "0.122 0.161 0.216", 198, y, value);
    ops.push("0.898 0.906 0.922 RG");
    ops.push("0.6 w");
    ops.push(`54 ${y - 9} m 432 ${y - 9} l S`);
    y -= 32;
  }

  // Verification Strip Box
  ops.push("0.973 0.969 0.949 rg");
  ops.push("54 218 486 146 re f");
  ops.push("0.773 0.608 0.220 RG");
  ops.push("0.9 w");
  ops.push("54 218 486 146 re S");

  // Genuine Vector QR Code
  const qr = QRCode.create(data.verifyUrl, { errorCorrectionLevel: "M" });
  const moduleCount = qr.modules.size;
  const qrSizePts = 96;
  const cellSize = qrSizePts / moduleCount;
  const qrOriginX = 72;
  const qrOriginY = 246;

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
  drawText(ops, "F2", 8.5, "0.043 0.275 0.192", 84, 230, "SCAN TO VERIFY");

  // Center Verification Code & Status
  const shortCode = formatVerificationCode(data.verificationHash);
  drawText(ops, "F1", 9.5, "0.294 0.333 0.388", 206, 304, "Verification Code:");
  drawText(ops, "F2", 12, "0.043 0.275 0.192", 206, 286, shortCode);
  ops.push("0.918 0.957 0.937 rg");
  ops.push("206 254 132 20 re f");
  drawText(ops, "F2", 9.5, "0.043 0.275 0.192", 216, 260, "STATUS: VERIFIED");

  // Right Official Seal Circle
  ops.push("0.043 0.275 0.192 RG");
  ops.push("1.2 w");
  ops.push("420 250 100 74 re S");
  drawText(ops, "F2", 9, "0.043 0.275 0.192", 432, 300, "OFFICIAL SEAL");
  drawText(ops, "F1", 8.5, "0.043 0.275 0.192", 430, 282, "Nazim-e-Talimat");
  drawText(ops, "F1", 8.5, "0.294 0.333 0.388", 432, 266, "Jamia Madrasa");

  // Candidate Instructions Box
  drawText(ops, "F2", 10.5, "0.043 0.275 0.192", 54, 184, "IMPORTANT INSTRUCTIONS:");
  drawText(
    ops,
    "F1",
    9.5,
    "0.122 0.161 0.216",
    54,
    164,
    "1. Candidate must report to the exam hall at least 30 minutes prior to the scheduled time."
  );
  drawText(
    ops,
    "F1",
    9.5,
    "0.122 0.161 0.216",
    54,
    146,
    "2. Printed copy of this verified Admit Card is mandatory for entry into the examination hall."
  );
  drawText(
    ops,
    "F1",
    9.5,
    "0.122 0.161 0.216",
    54,
    128,
    "3. Mobile phones or unauthorized electronic devices are strictly prohibited inside the exam room."
  );
  drawText(
    ops,
    "F1",
    9,
    "0.294 0.333 0.388",
    54,
    72,
    "Verify online: /admission/verify/" + data.verificationHash
  );

  return finalizeSinglePagePdf(ops);
}
