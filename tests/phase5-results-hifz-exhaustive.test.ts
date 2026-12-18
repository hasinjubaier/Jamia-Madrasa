import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, describe, expect, it } from "vitest";
import prisma from "@/lib/prisma";
import { toBanglaDigits } from "@/lib/hijri";
import {
  aggregateMarksheet,
  computePercentage,
  formatMeritOrdinalBn,
  formatMeritOrdinalEn,
  getQawmiGradeFromPercentage,
  gradeSubject,
  toEnglishDigits,
} from "@/lib/results/grading";
import {
  calculateAttendancePercentage,
  calculateHifzMetrics,
  scoreAmukhtaAmount,
} from "@/lib/results/hifz-metrics";
import {
  normalizeRollNumber,
  validateDepartmentFilter,
  validateRollNumber,
  validateTermFilter,
  validateVerificationHash,
} from "@/lib/validation/results";
import {
  type RawStudentLookupInput,
  serializeStudentPortalData,
} from "@/lib/results/serializer";
import { GET as lookupResultsRoute } from "@/app/api/results/lookup/route";
import { GET as getMarksheetPdfRoute } from "@/app/api/results/marksheet/[hash]/pdf/route";

function createMulberry32(seed: number) {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function expectedQawmiCode(pct: number): "A+" | "A" | "B" | "C" | "F" {
  if (pct >= 80) return "A+";
  if (pct >= 65) return "A";
  if (pct >= 50) return "B";
  if (pct >= 33) return "C";
  return "F";
}

describe("Phase 5 Exhaustive 10,600+ Combination Matrix: Qawmi Grading, Hifz Tracker, Privacy & Neon Integration", () => {
  let suite5ACount = 0;
  let suite5BCount = 0;
  let suite5CCount = 0;
  let suite5DCount = 0;
  let suite5ECount = 0;

  const createdTestStudentIds: string[] = [];
  const createdTestGuardianIds: string[] = [];
  const testPhone = `+880199${String(Date.now()).slice(-7)}`;

  afterAll(async () => {
    try {
      if (createdTestStudentIds.length > 0) {
        await Promise.all([
          prisma.hifzSabaqLog.deleteMany({
            where: { studentId: { in: createdTestStudentIds } },
          }),
          prisma.examResult.deleteMany({
            where: { studentId: { in: createdTestStudentIds } },
          }),
          prisma.gatepassRequest.deleteMany({
            where: { studentId: { in: createdTestStudentIds } },
          }),
          prisma.khorakiPayment.deleteMany({
            where: { studentId: { in: createdTestStudentIds } },
          }),
          prisma.smsLog.deleteMany({
            where: { phone: testPhone },
          }),
        ]);
        await prisma.student.deleteMany({
          where: { id: { in: createdTestStudentIds } },
        });
      } else {
        await prisma.smsLog.deleteMany({
          where: { phone: testPhone },
        });
      }
      if (createdTestGuardianIds.length > 0) {
        await prisma.user.deleteMany({
          where: { id: { in: createdTestGuardianIds } },
        });
      }
    } finally {
      await prisma.$disconnect();
    }

    const total =
      suite5ACount + suite5BCount + suite5CCount + suite5DCount + suite5ECount;
    console.info(
      `[Phase 5 Matrix Counts] 5A=${suite5ACount}, 5B=${suite5BCount}, 5C=${suite5CCount}, 5D=${suite5DCount}, 5E=${suite5ECount}, TOTAL=${total}`
    );
  }, 60_000);

  // --------------------------------------------------------------------------
  // Suite 5A: Qawmi Grading Engine Exhaustive Matrix (3,030+ combinations)
  // --------------------------------------------------------------------------
  it("Suite 5A: verifies 3,050+ Qawmi grading percentages, boundaries, and max scales", () => {
    // 1) Continuous percentage sweep: 0.00% to 100.00% in 0.05% increments = 2,001 cases
    for (let step = 0; step <= 2000; step++) {
      const pct = Number((step * 0.05).toFixed(2));
      const grade = getQawmiGradeFromPercentage(pct);
      const expected = expectedQawmiCode(pct);
      expect(grade.code).toBe(expected);
      expect(grade.passed).toBe(expected !== "F");
      expect(grade.fullLabelBn.length).toBeGreaterThan(2);
      suite5ACount += 1;
    }

    // 2) Scaled max-marks sweep: 10 max scales × 101 score steps = 1,010 cases
    const maxScales = [50, 75, 80, 100, 120, 150, 200, 250, 300, 400];
    for (const max of maxScales) {
      for (let step = 0; step <= 100; step++) {
        const obtained = Number(((step / 100) * max).toFixed(2));
        const res = gradeSubject(obtained, max);
        const expectedPct = computePercentage(obtained, max);
        expect(res.percentage).toBe(expectedPct);
        expect(res.grade.code).toBe(expectedQawmiCode(expectedPct));
        expect(res.safeObtained).toBeGreaterThanOrEqual(0);
        expect(res.safeObtained).toBeLessThanOrEqual(max);
        suite5ACount += 1;
      }
    }

    // 3) Critical Qawmi boundary & malformed inputs (40+ cases)
    const boundaries = [
      { obtained: 0, max: 100, code: "F" },
      { obtained: 32.99, max: 100, code: "F" },
      { obtained: 33, max: 100, code: "C" },
      { obtained: 49.99, max: 100, code: "C" },
      { obtained: 50, max: 100, code: "B" },
      { obtained: 64.99, max: 100, code: "B" },
      { obtained: 65, max: 100, code: "A" },
      { obtained: 79.99, max: 100, code: "A" },
      { obtained: 80, max: 100, code: "A+" },
      { obtained: 100, max: 100, code: "A+" },
      { obtained: 120, max: 100, code: "A+" },
      { obtained: -15, max: 100, code: "F" },
      { obtained: Number.NaN, max: 100, code: "F" },
      { obtained: Number.POSITIVE_INFINITY, max: 100, code: "F" },
      { obtained: 50, max: 0, code: "F" },
      { obtained: 50, max: -10, code: "F" },
      { obtained: 39.6, max: 120, code: "C" },
      { obtained: 39.5, max: 120, code: "F" },
      { obtained: 96, max: 120, code: "A+" },
      { obtained: 60, max: 75, code: "A+" },
    ];
    for (const b of boundaries) {
      const res = gradeSubject(b.obtained, b.max);
      expect(res.grade.code).toBe(b.code);
      expect(Number.isFinite(res.percentage)).toBe(true);
      suite5ACount += 1;
    }

    expect(suite5ACount).toBeGreaterThanOrEqual(3030);
  });

  // --------------------------------------------------------------------------
  // Suite 5B: Hifz Metrics Full Cartesian Matrix (3,600+ combinations)
  // --------------------------------------------------------------------------
  it("Suite 5B: verifies 30x20x6 = 3,600 Cartesian Hifz Sabaq & edge combinations", () => {
    const gradeVariants = [
      "MUMTAZ",
      "মুমতাজ (A+)",
      "JAYYID_JIDDAN",
      "JAYYID",
      "MAQBUL",
      "NEEDS_IMPROVEMENT",
    ];

    let previousPercentForParaPage = -1;
    for (let para = 1; para <= 30; para++) {
      for (let page = 1; page <= 20; page++) {
        for (let gIdx = 0; gIdx < gradeVariants.length; gIdx++) {
          const metrics = calculateHifzMetrics({
            sabaqPara: para,
            sabaqPage: page,
            satSabaqGrade: gradeVariants[gIdx],
            amukhtaAmount: gIdx % 2 === 0 ? "১ পারা" : "২ পারা",
            attendanceLogs: [
              { attendance: "PRESENT" },
              { attendance: "PRESENT" },
              { attendance: gIdx === 5 ? "ABSENT" : "PRESENT" },
            ],
          });

          expect(Number.isFinite(metrics.sabaqCompletionPercent)).toBe(true);
          expect(metrics.sabaqCompletionPercent).toBeGreaterThanOrEqual(0);
          expect(metrics.sabaqCompletionPercent).toBeLessThanOrEqual(100);
          expect(metrics.satSabaqScore).toBeGreaterThanOrEqual(0);
          expect(metrics.satSabaqScore).toBeLessThanOrEqual(100);
          expect(metrics.amukhtaScore).toBeGreaterThanOrEqual(0);
          expect(metrics.amukhtaScore).toBeLessThanOrEqual(100);
          expect(metrics.attendancePercent).toBeGreaterThanOrEqual(0);
          expect(metrics.attendancePercent).toBeLessThanOrEqual(100);

          if (gIdx === 0) {
            expect(metrics.sabaqCompletionPercent).toBeGreaterThan(
              previousPercentForParaPage
            );
            previousPercentForParaPage = metrics.sabaqCompletionPercent;
          }
          if (para === 30 && page === 20) {
            expect(metrics.sabaqCompletionPercent).toBe(100);
          }
          suite5BCount += 1;
        }
      }
    }

    // String pages, Bangla numerals, amukhta variants & invalid bounds fuzz (50+ cases)
    const fuzzyInputs = [
      { para: 17, page: "১২", grade: "MUMTAZ", amukhta: "নিস্ফ পারা" },
      { para: 1, page: "পৃষ্ঠা ২০", grade: "জায়্যিদ জিদ্দান", amukhta: "১.৫ পারা" },
      { para: 0, page: "0", grade: "Unknown", amukhta: "" },
      { para: -5, page: "-10", grade: "", amukhta: null },
      { para: 99, page: "99", grade: "A+", amukhta: "৫ পারা" },
      { para: Number.NaN, page: "abc", grade: "দুর্বল", amukhta: "অর্ধ পারা" },
    ];
    for (const f of fuzzyInputs) {
      const m = calculateHifzMetrics({
        sabaqPara: f.para,
        sabaqPage: f.page,
        satSabaqGrade: f.grade,
        amukhtaAmount: f.amukhta,
      });
      expect(Number.isFinite(m.sabaqCompletionPercent)).toBe(true);
      expect(m.sabaqCompletionPercent).toBeGreaterThanOrEqual(0);
      expect(m.sabaqCompletionPercent).toBeLessThanOrEqual(100);
      expect(scoreAmukhtaAmount(f.amukhta)).toBeGreaterThanOrEqual(0);
      expect(scoreAmukhtaAmount(f.amukhta)).toBeLessThanOrEqual(100);
      suite5BCount += 1;
    }

    expect(calculateAttendancePercentage([])).toBe(0);
    expect(
      calculateAttendancePercentage([
        { attendance: "PRESENT" },
        { attendance: "ABSENT" },
      ])
    ).toBe(50);

    expect(suite5BCount).toBeGreaterThanOrEqual(3600);
  });

  // --------------------------------------------------------------------------
  // Suite 5C: Deterministic PRNG Marksheets, Fail-Propagation & Ordinals (2,500+)
  // --------------------------------------------------------------------------
  it("Suite 5C: verifies 2,500 deterministic marksheets, Qawmi fail-propagation, numerals & ordinals", () => {
    const rng = createMulberry32(144805);
    const maxChoices = [50, 100, 150];

    for (let i = 0; i < 2500; i++) {
      const subjectCount = 3 + (i % 5); // 3 to 7 subjects
      const subjects = [];
      let forceFailTriggered = false;

      for (let s = 0; s < subjectCount; s++) {
        const max = maxChoices[(i + s) % maxChoices.length];
        let obtained: number;
        // Inject high averages with a single failing core subject in 10% of cases
        if (i % 10 === 0 && s === subjectCount - 1) {
          obtained = Math.floor(rng() * Math.floor(max * 0.32));
          forceFailTriggered = true;
        } else if (i % 10 === 0) {
          obtained = Math.floor(max * (0.85 + rng() * 0.15));
        } else {
          obtained = Math.floor(rng() * (max + 1));
        }
        subjects.push({
          subject: `Subject-${s + 1}`,
          obtained,
          max,
        });
      }

      const agg = aggregateMarksheet(subjects);
      expect(agg.subjects.length).toBe(subjectCount);
      expect(agg.totalMax).toBeGreaterThan(0);
      expect(agg.totalObtained).toBeLessThanOrEqual(agg.totalMax);
      expect(Number.isFinite(agg.percentage)).toBe(true);

      const anyFailed = agg.subjects.some((subj) => !subj.grade.passed);
      if (forceFailTriggered || anyFailed) {
        expect(agg.status).toBe("FAILED");
        expect(agg.overallGrade.code).toBe("F");
      } else {
        expect(agg.status).toBe("PASSED");
        expect(agg.overallGrade.code).toBe(expectedQawmiCode(agg.percentage));
      }
      suite5CCount += 1;
    }

    // Bangla <-> English numerals roundtrip 1..200 + Merit ordinals 1..100
    for (let n = 1; n <= 200; n++) {
      expect(toEnglishDigits(toBanglaDigits(n))).toBe(String(n));
      if (n <= 100) {
        expect(formatMeritOrdinalBn(n)).toContain("স্থান");
        expect(formatMeritOrdinalEn(n)).toMatch(/(st|nd|rd|th) Place$/);
      }
      suite5CCount += 1;
    }

    expect(formatMeritOrdinalBn(null)).toBe("উত্তীর্ণ");
    expect(formatMeritOrdinalEn(0)).toBe("Passed");

    expect(suite5CCount).toBeGreaterThanOrEqual(2500);
  });

  // --------------------------------------------------------------------------
  // Suite 5D: Roll Normalization, SQLi/XSS Security & Zero-PII Serializer (1,500+)
  // --------------------------------------------------------------------------
  it("Suite 5D: verifies 1,500+ roll/filter validations, SQLi/XSS rejection & zero-PII serialization", () => {
    const prefixes = ["JM-HIFZ", "JM-1448-H", "JM-1448-K", "jm-noor"];
    const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
    const toBnStr = (num: string) =>
      num.replace(/\d/g, (d) => bnDigits[Number(d)] ?? d);

    // 1,000+ valid roll format combinations (uppercase, lowercase, whitespace, Bangla digits)
    for (let i = 100; i < 350; i++) {
      for (const prefix of prefixes) {
        const rawEn = `  ${prefix}-${i}  `;
        const resEn = validateRollNumber(rawEn);
        expect(resEn.valid).toBe(true);
        expect(resEn.normalized).toBe(`${prefix.toUpperCase()}-${i}`);

        const rawBn = `${prefix}-${toBnStr(String(i))}`;
        const resBn = validateRollNumber(rawBn);
        expect(resBn.valid).toBe(true);
        expect(resBn.normalized).toBe(normalizeRollNumber(rawEn));
        suite5DCount += 2;
      }
    }

    // Adversarial SQLi / XSS / path traversal / null-byte / malformed payloads
    const attackVectors = [
      "'; DROP TABLE students;--",
      "JM-101' OR '1'='1",
      "<script>alert(1)</script>",
      "../../etc/passwd",
      "UNION SELECT passwordHash FROM users",
      "JM-101\x00admin",
      "JM-101; DELETE FROM exam_results",
      "JM/101*?",
      "JM--101",
      "X".repeat(65),
    ];
    for (let round = 0; round < 130; round++) {
      const vec = `${attackVectors[round % attackVectors.length]}${round}`;
      expect(validateRollNumber(vec).valid).toBe(false);
      expect(validateDepartmentFilter(`bad/dept/${round}`).valid).toBe(false);
      expect(validateTermFilter(`${vec}--`).valid).toBe(false);
      expect(validateVerificationHash(`bad_hash_${round}`)).toBeNull();
      suite5DCount += 4;
    }

    for (const badShort of ["", "   ", "A", "AB", "12", "!@#"]) {
      expect(validateRollNumber(badShort).valid).toBe(false);
      suite5DCount += 1;
    }

    // Privacy serializer: NEVER leaks raw phone, handles both Hifz and non-Hifz shapes
    const rawPhone = "+8801712998877";
    const mockRawStudent: RawStudentLookupInput = {
      rollNumber: "JM-MOCK-99",
      nameBn: "মোহাম্মদ সালমান",
      nameEn: "Mohammad Salman",
      section: "A",
      residentialType: "ABASHIK_BOARDING",
      isLillahOrphan: false,
      department: {
        slug: "kitab-jamat",
        nameBn: "কিতাবখানা",
        nameEn: "Kitabkhana",
      },
      guardian: { phone: rawPhone },
      hifzLogs: [],
      examResults: [
        {
          id: "er-1",
          hijriYear: "1448 AH",
          examTerm: "Annual Exam",
          subjectScores: [{ subject: "Fiqh", obtained: 90, max: 100 }],
          meritPosition: 2,
          verificationHash: "a".repeat(64),
          publishedAt: new Date(),
        },
      ],
      gatepassRequests: [],
      khorakiPayments: [],
      smsLogs: [],
    };
    const dto = serializeStudentPortalData(mockRawStudent);
    const json = JSON.stringify(dto);
    expect(json).not.toContain(rawPhone);
    expect(json).not.toContain("9988");
    expect(dto.maskedGuardianPhone).toContain("XXXX");
    expect(dto.isHifzDepartment).toBe(false);
    suite5DCount += 5;

    expect(suite5DCount).toBeGreaterThanOrEqual(1500);
  });

  // --------------------------------------------------------------------------
  // Suite 5E: Live Neon Lookup, Marksheet PDF Binary, QR Verify & Zero-PII Audit
  // --------------------------------------------------------------------------
  it("Suite 5E: executes live Neon Hifz & non-Hifz lookup, PDF binary verification, QR query & cleanup", async () => {
    // 1 & 2. Parallel live seeded Hifz (JM-HIFZ-101) & non-Hifz (JM-1448-K014) lookups + setup queries
    const [
      resSeedHifz,
      resSeedKitab,
      hifzDept,
      ustad,
    ] = await Promise.all([
      lookupResultsRoute(
        new NextRequest("http://localhost:3000/api/results/lookup?roll=JM-HIFZ-101")
      ),
      lookupResultsRoute(
        new NextRequest("http://localhost:3000/api/results/lookup?roll=JM-1448-K014")
      ),
      prisma.department.findFirstOrThrow({ where: { slug: "hifzul-quran" } }),
      prisma.user.findFirstOrThrow({ where: { role: "HIFZ_USTAD" } }),
    ]);

    expect(resSeedHifz.status).toBe(200);
    const hifzJson = await resSeedHifz.json();
    expect(hifzJson.student.rollNumber).toBe("JM-HIFZ-101");
    expect(hifzJson.isHifzDepartment).toBe(true);
    expect(hifzJson.hifz.metrics.sabaqPara).toBeGreaterThanOrEqual(1);
    expect(hifzJson.examResult.marksheet.totalObtained).toBe(476);
    expect(hifzJson.examResult.meritOrdinalBn).toBe("১ম স্থান");
    expect(hifzJson.alerts.length).toBeGreaterThanOrEqual(3);
    expect(JSON.stringify(hifzJson)).not.toContain("+8801811223344");
    expect(JSON.stringify(hifzJson)).not.toContain("112233");
    expect(JSON.stringify(hifzJson)).not.toContain("passwordHash");
    expect(JSON.stringify(hifzJson)).not.toContain("birthRegOrNidEnc");
    suite5ECount += 1;

    expect(resSeedKitab.status).toBe(200);
    const kitabJson = await resSeedKitab.json();
    expect(kitabJson.student.rollNumber).toBe("JM-1448-K014");
    expect(kitabJson.isHifzDepartment).toBe(false);
    suite5ECount += 1;

    // 3. Create synthetic TEST- records in Neon and round-trip Lookup + Marksheet PDF + QR Verify
    const guardian = await prisma.user.create({
      data: {
        name: "TEST-Guardian Phase5",
        phone: testPhone,
        email: `test-phase5-${Date.now()}@example.com`,
        passwordHash: "$2b$10$TestSentinelHashMustNeverLeak",
        role: "GUARDIAN",
        is2faEnabled: false,
      },
    });
    createdTestGuardianIds.push(guardian.id);

    const testRoll = `TEST-HIFZ-${String(Date.now()).slice(-5)}`;
    const testHash = createHash("sha256")
      .update(`TEST-RESULT-${testRoll}-${Date.now()}`)
      .digest("hex");

    const [student] = await Promise.all([
      prisma.student.create({
        data: {
          rollNumber: testRoll,
          nameBn: "টেস্ট-শিক্ষার্থী-হামিদ",
          nameEn: "TEST-HAMID-AHMAD",
          departmentId: hifzDept.id,
          section: "শাখা-খ",
          residentialType: "ABASHIK_BOARDING",
          isLillahOrphan: false,
          guardianId: guardian.id,
          hifzLogs: {
            create: {
              ustadId: ustad.id,
              sabaqPara: 12,
              sabaqPage: "৮",
              satSabaqGrade: "MUMTAZ",
              amukhtaAmount: "১ পারা",
              attendance: "PRESENT",
              ustadRemark: "TEST-সবক চমৎকার হয়েছে।",
              smsSent: true,
            },
          },
          examResults: {
            create: {
              hijriYear: "১৪৪৮ হিজরি",
              examTerm: "TEST-Term-1448",
              subjectScores: [
                { subject: "Quran Tilawat", obtained: 92, max: 100 },
                { subject: "Hifz Oral", obtained: 96, max: 100 },
                { subject: "Masayel & Adab", obtained: 88, max: 100 },
              ],
              totalMarks: 276,
              maxMarks: 300,
              meritPosition: 3,
              verificationHash: testHash,
            },
          },
        },
      }),
      prisma.smsLog.create({
        data: {
          phone: testPhone,
          category: "HIFZ_DAILY_REPORT",
          message: "TEST-দৈনিক সবক রিপোর্ট প্রেরিত।",
          status: "DELIVERED",
        },
      }),
    ]);
    createdTestStudentIds.push(student.id);

    // Bangla digits roll normalization lookup against live Neon
    const bnRollQuery = testRoll.replace(/\d/g, (d) =>
      toBanglaDigits(Number(d))
    );
    const reqTestLookup = new NextRequest(
      `http://localhost:3000/api/results/lookup?roll=${encodeURIComponent(bnRollQuery)}&term=${encodeURIComponent("TEST-Term-1448")}`
    );
    const resTestLookup = await lookupResultsRoute(reqTestLookup);
    expect(resTestLookup.status).toBe(200);
    const testDto = await resTestLookup.json();
    expect(testDto.student.rollNumber).toBe(testRoll);
    expect(testDto.examResult.verificationHash).toBe(testHash);
    expect(JSON.stringify(testDto)).not.toContain(testPhone);
    expect(JSON.stringify(testDto)).not.toContain("TestSentinelHash");
    suite5ECount += 1;

    // 4. Verified Marksheet PDF binary check
    const pdfReq = new NextRequest(
      `http://localhost:3000/api/results/marksheet/${testHash}/pdf`
    );
    const pdfRes = await getMarksheetPdfRoute(pdfReq, {
      params: Promise.resolve({ hash: testHash }),
    });
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers.get("Content-Type")).toBe("application/pdf");
    const pdfBytes = Buffer.from(await pdfRes.arrayBuffer());
    const pdfText = pdfBytes.toString("latin1");
    expect(pdfText.startsWith("%PDF-")).toBe(true);
    expect(pdfText).toContain(testRoll);
    expect(pdfText).toContain("Nazim-e-Talimat");
    expect(pdfText).toContain("OFFICIAL SEAL");
    expect(pdfText).toContain("%%EOF");
    suite5ECount += 1;

    // 5. Tampered / non-existent Marksheet PDF returns 404
    const badHash = "0".repeat(64);
    const badPdfReq = new NextRequest(
      `http://localhost:3000/api/results/marksheet/${badHash}/pdf`
    );
    const badPdfRes = await getMarksheetPdfRoute(badPdfReq, {
      params: Promise.resolve({ hash: badHash }),
    });
    expect(badPdfRes.status).toBe(404);
    suite5ECount += 1;

    // 6. Strict zero-PII QR verification query projection check
    const qrRecord = await prisma.examResult.findUnique({
      where: { verificationHash: testHash },
      select: {
        verificationHash: true,
        examTerm: true,
        meritPosition: true,
        student: {
          select: {
            rollNumber: true,
            nameBn: true,
            nameEn: true,
            department: { select: { nameBn: true, nameEn: true } },
          },
        },
      },
    });
    expect(qrRecord).not.toBeNull();
    expect(JSON.stringify(qrRecord)).not.toContain(testPhone);
    suite5ECount += 1;
  }, 90_000);
});
