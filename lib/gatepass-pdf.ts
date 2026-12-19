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

function asciiSafe(value: string, fallback: string): string {
  const cleaned = value.replace(/[^\x20-\x7E]/g, " ").replace(/\s+/g, " ").trim();
  return cleaned.length > 0 ? cleaned.slice(0, 74) : fallback;
}

export interface GatepassPdfInput {
  gatepassId: string;
  studentNameEn: string;
  rollNumber: string;
  departmentNameEn: string;
  section?: string | null;
  leaveDays: number;
  reason: string;
  pickupPersonName: string;
  makerName: string;
  approverName: string;
  approverRole: string;
  issuedDateEn: string;
}

/**
 * Generates an official A4 single-page Jamia Madrasa Gatepass Approval Slip PDF
 * strictly for APPROVED gatepasses without leaking sensitive PII or hashes.
 */
export function buildGatepassSlipPdf(input: GatepassPdfInput): Buffer {
  const ops: string[] = [];
  const verificationId = `GP-${input.gatepassId.slice(-8).toUpperCase()}`;

  // Outer Emerald Border & Inner Gold Border
  ops.push("0.043 0.275 0.192 RG");
  ops.push("2.5 w");
  ops.push("28 36 539 770 re S");

  ops.push("0.773 0.608 0.220 RG");
  ops.push("1 w");
  ops.push("35 43 525 756 re S");

  // Header Canvas Box
  ops.push("0.973 0.969 0.949 rg");
  ops.push("36 690 523 108 re f");

  drawText(
    ops,
    "F2",
    17.5,
    "0.043 0.275 0.192",
    102,
    766,
    "JAMIA MADRASA - VERIFIED GATEPASS SLIP"
  );
  drawText(
    ops,
    "F1",
    9.5,
    "0.294 0.333 0.388",
    122,
    746,
    "Hathazari Municipality, Chattogram 4330, Bangladesh • info@jamiamadrasa.edu.bd"
  );

  // Approved Status Pill
  ops.push("0.043 0.275 0.192 rg");
  ops.push("148 704 298 24 re f");
  drawText(
    ops,
    "F2",
    10.5,
    "0.992 0.973 0.910",
    172,
    712,
    `STATUS: APPROVED GATEPASS • ${verificationId}`
  );

  // Details Table rows
  const rows: Array<[string, string]> = [
    ["Verification Reference ID:", verificationId],
    ["Student Roll Number:", asciiSafe(input.rollNumber, "JM-STUDENT")],
    ["Student Name:", asciiSafe(input.studentNameEn, "Jamia Student")],
    ["Department:", asciiSafe(input.departmentNameEn, "Academic Department")],
    ["Approved Leave Duration:", `${input.leaveDays} Day(s)`],
    ["Issue / Approval Date:", asciiSafe(input.issuedDateEn, "2026")],
    [
      "Authorized Pickup Person:",
      asciiSafe(input.pickupPersonName, "Registered Guardian"),
    ],
    [
      "Approved Purpose:",
      asciiSafe(input.reason, "Guardian / Medical / Family Leave Approved"),
    ],
    ["Requested / Recommended By:", asciiSafe(input.makerName, "Authorized Maker")],
    [
      "Checked & Approved By:",
      `${asciiSafe(input.approverName, "Academic Authority")} (${asciiSafe(input.approverRole, "STAFF")})`,
    ],
  ];

  let y = 640;
  for (let i = 0; i < rows.length; i++) {
    const [label, value] = rows[i];
    if (i % 2 === 0) {
      ops.push("0.973 0.969 0.949 rg");
      ops.push(`48 ${y - 7} 499 24 re f`);
    }
    ops.push("0.898 0.906 0.922 RG");
    ops.push("0.6 w");
    ops.push(`48 ${y - 7} 499 24 re S`);

    drawText(ops, "F2", 9.5, "0.294 0.333 0.388", 58, y + 1, label);
    drawText(ops, "F1", 10, "0.043 0.275 0.192", 218, y + 1, value);
    y -= 28;
  }

  // Verification Notice Box
  ops.push("0.992 0.973 0.910 rg");
  ops.push("48 250 499 88 re f");
  ops.push("0.773 0.608 0.220 RG");
  ops.push("1 w");
  ops.push("48 250 499 88 re S");

  drawText(
    ops,
    "F2",
    10.5,
    "0.043 0.275 0.192",
    62,
    314,
    "CAMPUS GATE SECURITY VERIFICATION INSTRUCTIONS"
  );
  drawText(
    ops,
    "F1",
    9.2,
    "0.122 0.161 0.216",
    62,
    292,
    "1. Gate security must verify guardian identity against Authorized Pickup Person above."
  );
  drawText(
    ops,
    "F1",
    9.2,
    "0.122 0.161 0.216",
    62,
    274,
    "2. Student must return to hostel before Asr on the scheduled return date."
  );
  drawText(
    ops,
    "F1",
    9.2,
    "0.122 0.161 0.216",
    62,
    256,
    `3. Issued via Maker-Checker dual verification (${verificationId}).`
  );

  // Official Seal Area
  ops.push("0.043 0.275 0.192 RG");
  ops.push("1.2 w");
  ops.push("420 120 120 50 re S");
  drawText(ops, "F2", 9.5, "0.043 0.275 0.192", 435, 148, "NAZIM-E-TALIMAT");
  drawText(ops, "F1", 8.5, "0.541 0.412 0.106", 442, 132, "Jamia Madrasa Seal");

  drawText(
    ops,
    "F1",
    8.5,
    "0.294 0.333 0.388",
    54,
    68,
    `Generated by Jamia Madrasa Portal • Reference: ${verificationId}`
  );

  return finalizeSinglePagePdf(ops);
}
