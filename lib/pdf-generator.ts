import type { AcademicDepartmentItem } from "@/lib/data/academic-content";

function escapePdfText(input: string): string {
  return input
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, " ");
}

function wrapAsciiLines(text: string, maxChars: number): string[] {
  const words = escapePdfText(text).trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Generates a self-contained, spec-compliant PDF 1.4 syllabus document for a
 * Jamia Madrasa department with zero heavy external binary dependencies.
 */
export function buildDepartmentSyllabusPdf(
  dept: AcademicDepartmentItem
): Buffer {
  const ops: string[] = [];

  // Deep Emerald Banner Header (#0B4631 -> 0.043 0.275 0.192)
  ops.push("0.043 0.275 0.192 rg");
  ops.push("0 730 595 112 re f");

  // Gold Accent Strip (#C59B38 -> 0.773 0.608 0.220)
  ops.push("0.773 0.608 0.220 rg");
  ops.push("0 726 595 4 re f");

  // Header Title Text (White)
  ops.push("BT");
  ops.push("/F2 18 Tf");
  ops.push("1 1 1 rg");
  ops.push("42 800 Td");
  ops.push(`(${escapePdfText("JAMIA MADRASA (BANGLADESH)")}) Tj`);
  ops.push("ET");

  ops.push("BT");
  ops.push("/F1 10 Tf");
  ops.push("0.992 0.973 0.910 rg");
  ops.push("42 782 Td");
  ops.push(
    `(${escapePdfText(
      "Official Academic Syllabus & Nesab | Email: info@jamiamadrasa.edu.bd"
    )}) Tj`
  );
  ops.push("ET");

  ops.push("BT");
  ops.push("/F2 13 Tf");
  ops.push("0.957 0.878 0.639 rg");
  ops.push("42 754 Td");
  ops.push(`(${escapePdfText(`${dept.titleEn} — Curriculum Overview`)}) Tj`);
  ops.push("ET");

  // Meta Info Box on Cream Tint (#F8F7F2 -> 0.973 0.969 0.949)
  ops.push("0.973 0.969 0.949 rg");
  ops.push("42 630 511 76 re f");
  ops.push("0.898 0.906 0.922 RG");
  ops.push("1 w");
  ops.push("42 630 511 76 re S");

  const durationAscii =
    dept.canonicalSlug === "noorani"
      ? "Duration: 3 Years (Primary Level)"
      : dept.canonicalSlug === "hifz"
        ? "Duration: 3-4 Years (Complete 30-Para Hifz)"
        : dept.canonicalSlug === "kitabkhana"
          ? "Duration: 8 Years (Dars-e-Nizami to Dawrah-e-Hadith)"
          : "Duration: 1-2 Years (Post-Takmil Specialization)";

  ops.push("BT");
  ops.push("/F2 11 Tf");
  ops.push("0.043 0.275 0.192 rg");
  ops.push("56 684 Td");
  ops.push(`(${escapePdfText(durationAscii)}) Tj`);
  ops.push("ET");

  ops.push("BT");
  ops.push("/F1 10 Tf");
  ops.push("0.122 0.161 0.216 rg");
  ops.push("56 666 Td");
  ops.push(`(${escapePdfText(`Board Standard: ${dept.boardAlignmentEn}`)}) Tj`);
  ops.push("ET");

  const descLines = wrapAsciiLines(dept.descriptionEn, 84);
  let y = 648;
  for (const line of descLines.slice(0, 2)) {
    ops.push("BT");
    ops.push("/F1 9.5 Tf");
    ops.push("0.294 0.333 0.388 rg");
    ops.push(`56 ${y} Td`);
    ops.push(`(${line}) Tj`);
    ops.push("ET");
    y -= 13;
  }

  // Section Heading: Core Curriculum & Kitab List
  ops.push("BT");
  ops.push("/F2 12 Tf");
  ops.push("0.043 0.275 0.192 rg");
  ops.push("42 596 Td");
  ops.push(`(${escapePdfText("CORE SUBJECTS, KITABS & SYLLABUS MODULES")}) Tj`);
  ops.push("ET");

  ops.push("0.773 0.608 0.220 RG");
  ops.push("1.2 w");
  ops.push("42 588 m 553 588 l S");

  // Curriculum Rows
  let rowY = 564;
  dept.curriculumSubjects.forEach((subject, idx) => {
    ops.push("0.992 0.973 0.910 rg");
    ops.push(`42 ${rowY - 46} 511 58 re f`);
    ops.push("0.898 0.906 0.922 RG");
    ops.push("0.8 w");
    ops.push(`42 ${rowY - 46} 511 58 re S`);

    ops.push("BT");
    ops.push("/F2 10.5 Tf");
    ops.push("0.043 0.275 0.192 rg");
    ops.push(`54 ${rowY - 4} Td`);
    ops.push(`(${escapePdfText(`${idx + 1}. ${subject.nameEn}`)}) Tj`);
    ops.push("ET");

    const focusLines = wrapAsciiLines(`Kitabs & Focus: ${subject.kitabsOrFocus}`, 82);
    let focusY = rowY - 22;
    for (const fl of focusLines.slice(0, 2)) {
      ops.push("BT");
      ops.push("/F1 9.5 Tf");
      ops.push("0.122 0.161 0.216 rg");
      ops.push(`54 ${focusY} Td`);
      ops.push(`(${fl}) Tj`);
      ops.push("ET");
      focusY -= 13;
    }

    rowY -= 74;
  });

  // Hijri Academic Calendar Summary Box
  ops.push("0.918 0.957 0.937 rg");
  ops.push(`42 ${rowY - 76} 511 76 re f`);
  ops.push("0.043 0.275 0.192 RG");
  ops.push("0.8 w");
  ops.push(`42 ${rowY - 76} 511 76 re S`);

  ops.push("BT");
  ops.push("/F2 10.5 Tf");
  ops.push("0.043 0.275 0.192 rg");
  ops.push(`54 ${rowY - 18} Td`);
  ops.push(`(${escapePdfText("HIJRI ACADEMIC SESSION (SHAWWAL TO SHABAN)")}) Tj`);
  ops.push("ET");

  const calendarLines = [
    "1. Shawwal 7-15: Annual Admissions & Classes Begin  |  2. Rabi al-Thani: 1st Term Exam",
    "3. Jumada al-Ula/Thani: 2nd Term Exam  |  4. Shaban: Annual & Befaq/Al-Haiatul Ulya Exam",
    "5. Ramadan - Shawwal 6: Ramadan & Eid-ul-Fitr Break",
  ];
  let calY = rowY - 36;
  for (const cl of calendarLines) {
    ops.push("BT");
    ops.push("/F1 9 Tf");
    ops.push("0.122 0.161 0.216 rg");
    ops.push(`54 ${calY} Td`);
    ops.push(`(${escapePdfText(cl)}) Tj`);
    ops.push("ET");
    calY -= 14;
  }

  // Footer
  ops.push("0.043 0.275 0.192 rg");
  ops.push("0 0 595 44 re f");
  ops.push("BT");
  ops.push("/F1 8.5 Tf");
  ops.push("1 1 1 rg");
  ops.push("42 18 Td");
  ops.push(
    `(${escapePdfText(
      "Jamia Madrasa | Hathazari, Chattogram, Bangladesh | Helpline: +880 1712-345678 | Govt. Reg. No. QW-1448"
    )}) Tj`
  );
  ops.push("ET");

  const streamContent = ops.join("\n");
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
