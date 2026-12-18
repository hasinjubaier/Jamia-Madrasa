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

function asciiSafeSummary(value: string, fallback: string): string {
  const cleaned = value.replace(/[^\x20-\x7E]/g, "").replace(/\s+/g, " ").trim();
  return cleaned.length > 0 ? cleaned.slice(0, 76) : fallback;
}

export interface NoticePdfInput {
  id: string;
  titleBn: string;
  summaryBn: string;
  categoryLabelEn: string;
  publishedDateEn: string;
  isPinned: boolean;
}

export interface KitabPdfInput {
  id: string;
  titleBn: string;
  authorOrSpeaker: string;
  fileSizeLabel: string;
}

/**
 * Generates an official Jamia Madrasa Circular Notice PDF with double borders.
 */
export function buildNoticePdf(notice: NoticePdfInput): Buffer {
  const ops: string[] = [];

  ops.push("0.043 0.275 0.192 RG");
  ops.push("2.5 w");
  ops.push("28 36 539 770 re S");

  ops.push("0.773 0.608 0.220 RG");
  ops.push("1 w");
  ops.push("35 43 525 756 re S");

  ops.push("0.973 0.969 0.949 rg");
  ops.push("36 692 523 106 re f");

  drawText(ops, "F2", 18, "0.043 0.275 0.192", 132, 766, "JAMIA MADRASA - OFFICIAL NOTICE");
  drawText(
    ops,
    "F1",
    9.5,
    "0.294 0.333 0.388",
    126,
    746,
    "Hathazari Municipality, Chattogram 4330, Bangladesh • info@jamiamadrasa.edu.bd"
  );

  ops.push("0.043 0.275 0.192 rg");
  ops.push("140 708 315 24 re f");
  drawText(
    ops,
    "F2",
    10.5,
    "0.992 0.973 0.910",
    168,
    716,
    notice.isPinned
      ? "PINNED INSTITUTIONAL CIRCULAR • 1448 AH"
      : "INSTITUTIONAL NOTICE & CIRCULAR • 1448 AH"
  );

  drawText(ops, "F2", 11, "0.043 0.275 0.192", 54, 658, `Notice Ref ID: ${notice.id}`);
  drawText(ops, "F1", 10, "0.294 0.333 0.388", 54, 638, `Category: ${notice.categoryLabelEn}`);
  drawText(
    ops,
    "F1",
    10,
    "0.294 0.333 0.388",
    54,
    618,
    `Published Date: ${notice.publishedDateEn} (Jumada al-Ukhra 1448 AH)`
  );

  ops.push("0.918 0.957 0.937 rg");
  ops.push("52 470 490 120 re f");
  ops.push("0.043 0.275 0.192 RG");
  ops.push("0.8 w");
  ops.push("52 470 490 120 re S");

  drawText(
    ops,
    "F2",
    10.5,
    "0.043 0.275 0.192",
    66,
    566,
    "CIRCULAR SUBJECT & VERIFIED REFERENCE"
  );
  drawText(
    ops,
    "F1",
    9.5,
    "0.122 0.161 0.216",
    66,
    544,
    `Title Ref: ${asciiSafeSummary(notice.titleBn, "Official Notice Published on Jamia Madrasa Portal")}`
  );
  drawText(
    ops,
    "F1",
    9.5,
    "0.122 0.161 0.216",
    66,
    524,
    `Details: ${asciiSafeSummary(notice.summaryBn, "Please read full Bangla circular on /notices.")}`
  );
  drawText(
    ops,
    "F1",
    9,
    "0.294 0.333 0.388",
    66,
    494,
    "All students and guardians are requested to follow dates and exam instructions strictly."
  );

  drawText(ops, "F2", 10, "0.043 0.275 0.192", 360, 145, "Office of the Muhtamim / Nazim-e-Talimat");
  drawText(ops, "F1", 9, "0.294 0.333 0.388", 360, 128, "Jamia Madrasa • Govt. Reg. No. QW-1448");
  drawText(ops, "F1", 8.5, "0.294 0.333 0.388", 54, 72, "Verified digital circular copy — https://www.jamiamadrasa.edu.bd/notices");

  return finalizeSinglePagePdf(ops);
}

/**
 * Generates an official Digital Kutubkhana Book Cover & Archive PDF.
 */
export function buildKitabCoverPdf(kitab: KitabPdfInput): Buffer {
  const ops: string[] = [];

  ops.push("0.043 0.275 0.192 RG");
  ops.push("2.5 w");
  ops.push("28 36 539 770 re S");

  ops.push("0.773 0.608 0.220 RG");
  ops.push("1 w");
  ops.push("35 43 525 756 re S");

  ops.push("0.973 0.969 0.949 rg");
  ops.push("36 692 523 106 re f");

  drawText(ops, "F2", 17.5, "0.043 0.275 0.192", 118, 766, "JAMIA MADRASA DIGITAL KUTUBKHANA");
  drawText(
    ops,
    "F1",
    9.5,
    "0.294 0.333 0.388",
    144,
    746,
    "Traditional Islamic Library & Academic Kitab Archive"
  );

  ops.push("0.043 0.275 0.192 rg");
  ops.push("146 708 302 24 re f");
  drawText(
    ops,
    "F2",
    10.5,
    "0.992 0.973 0.910",
    166,
    716,
    "OFFICIAL DIGITAL KUTUBKHANA COVER SHEET"
  );

  drawText(ops, "F2", 11, "0.043 0.275 0.192", 54, 650, `Catalog ID: ${kitab.id}`);
  drawText(
    ops,
    "F1",
    10,
    "0.294 0.333 0.388",
    54,
    630,
    `Title Ref: ${asciiSafeSummary(kitab.titleBn, "Classical Islamic Kitab Edition")}`
  );
  drawText(
    ops,
    "F1",
    10,
    "0.294 0.333 0.388",
    54,
    610,
    `Author / Compiler: ${asciiSafeSummary(kitab.authorOrSpeaker, "Classical Hanafi & Hadith Scholarship")}`
  );
  drawText(ops, "F2", 10, "0.541 0.412 0.106", 54, 590, `Archive Format / Size: ${kitab.fileSizeLabel}`);

  ops.push("0.992 0.973 0.910 rg");
  ops.push("52 465 490 95 re f");
  ops.push("0.773 0.608 0.220 RG");
  ops.push("0.9 w");
  ops.push("52 465 490 95 re S");

  drawText(
    ops,
    "F2",
    10,
    "0.043 0.275 0.192",
    66,
    534,
    "ACADEMIC SYLLABUS & COPYRIGHT NOTICE"
  );
  drawText(
    ops,
    "F1",
    9.2,
    "0.122 0.161 0.216",
    66,
    512,
    "Prepared for students and scholars of Jamia Madrasa under Befaqul Madarisil Arabia curriculum."
  );
  drawText(
    ops,
    "F1",
    9.2,
    "0.122 0.161 0.216",
    66,
    492,
    "Permitted exclusively for educational, Dawah, and academic research use."
  );

  drawText(ops, "F2", 10, "0.043 0.275 0.192", 370, 145, "Chief Librarian • Darul Kutub");
  drawText(ops, "F1", 9, "0.294 0.333 0.388", 370, 128, "Jamia Madrasa, Hathazari");
  drawText(ops, "F1", 8.5, "0.294 0.333 0.388", 54, 72, "Jamia Madrasa Digital Library — https://www.jamiamadrasa.edu.bd/notices");

  return finalizeSinglePagePdf(ops);
}
