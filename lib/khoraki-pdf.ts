import { amountToWordsBdt, formatBdtNumberEn } from "@/lib/zakat";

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

export interface KhorakiReceiptPdfInput {
  receiptNo: string;
  studentNameEn: string;
  rollNumber: string;
  departmentNameEn: string;
  billingMonth: string;
  amountBdt: number;
  channel: string;
  gatewayTrxId?: string | null;
  dateLabelEn: string;
}

/**
 * Generates an official Jamia Madrasa Student Boarding Khoraki Receipt PDF
 * without any headless browser or sensitive PII leakage.
 */
export function buildKhorakiReceiptPdf(input: KhorakiReceiptPdfInput): Buffer {
  const ops: string[] = [];
  const words = amountToWordsBdt(input.amountBdt);
  const formattedAmt = formatBdtNumberEn(input.amountBdt);

  ops.push("0.043 0.275 0.192 RG");
  ops.push("2.5 w");
  ops.push("28 36 539 770 re S");

  ops.push("0.773 0.608 0.220 RG");
  ops.push("1 w");
  ops.push("35 43 525 756 re S");

  ops.push("0.973 0.969 0.949 rg");
  ops.push("36 690 523 108 re f");

  drawText(
    ops,
    "F2",
    17.5,
    "0.043 0.275 0.192",
    102,
    766,
    "JAMIA MADRASA - OFFICIAL KHORAKI RECEIPT"
  );
  drawText(
    ops,
    "F1",
    9.5,
    "0.294 0.333 0.388",
    120,
    746,
    "Hathazari Municipality, Chattogram 4330, Bangladesh • info@jamiamadrasa.edu.bd"
  );

  ops.push("0.043 0.275 0.192 rg");
  ops.push("155 704 285 24 re f");
  drawText(
    ops,
    "F2",
    10.5,
    "0.992 0.973 0.910",
    182,
    712,
    `VERIFIED BOARDING KHORAKI • ${asciiSafe(input.receiptNo, "JM-KHK")}`
  );

  const rows: Array<[string, string]> = [
    ["Receipt Number:", asciiSafe(input.receiptNo, "JM-KHK")],
    ["Student Roll Number:", asciiSafe(input.rollNumber, "JM-STUDENT")],
    ["Student Name:", asciiSafe(input.studentNameEn, "Jamia Student")],
    ["Department:", asciiSafe(input.departmentNameEn, "Academic Division")],
    ["Billing Month Ref:", asciiSafe(input.billingMonth, "Monthly Boarding Fee")],
    ["Amount Received (BDT):", `BDT ${formattedAmt}/- (${words.en})`],
    ["Payment Channel:", asciiSafe(input.channel, "CASH_OFFICE")],
    [
      "Gateway / Reference ID:",
      asciiSafe(input.gatewayTrxId ?? input.receiptNo, input.receiptNo),
    ],
    ["Payment Status:", "AUTO_VERIFIED (Settled in Accounts Ledger)"],
    ["Issue Date & Time:", asciiSafe(input.dateLabelEn, "2026")],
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
    drawText(ops, "F1", 9.5, "0.043 0.275 0.192", 218, y + 1, value);
    y -= 28;
  }

  ops.push("0.992 0.973 0.910 rg");
  ops.push("48 270 499 68 re f");
  ops.push("0.773 0.608 0.220 RG");
  ops.push("1 w");
  ops.push("48 270 499 68 re S");

  drawText(
    ops,
    "F2",
    10,
    "0.043 0.275 0.192",
    62,
    314,
    "SHARIAH ACCOUNT SEGREGATION NOTICE"
  );
  drawText(
    ops,
    "F1",
    9,
    "0.122 0.161 0.216",
    62,
    292,
    "Student Boarding Khoraki is maintained separately from Zakat Tamlik & Lillah funds."
  );

  drawText(ops, "F2", 10, "0.043 0.275 0.192", 400, 145, "Chief Accountant");
  drawText(ops, "F1", 9, "0.294 0.333 0.388", 400, 128, "Jamia Madrasa Accounts Office");
  drawText(
    ops,
    "F1",
    8.5,
    "0.294 0.333 0.388",
    54,
    68,
    "Jamia Madrasa Shariah Ledger • https://www.jamiamadrasa.edu.bd/portal/admin/accounts"
  );

  return finalizeSinglePagePdf(ops);
}
