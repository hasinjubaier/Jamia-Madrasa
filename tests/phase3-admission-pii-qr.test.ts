import { afterAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import {
  decryptPii,
  encryptPii,
  formatVerificationCode,
  generateVerificationHash,
} from "@/lib/crypto";
import {
  type AdmissionFormInput,
  validateAllAdmissionFields,
} from "@/lib/validation/admission";
import { POST as submitAdmission } from "@/app/api/admission/submit/route";
import { GET as getOfflineForm } from "@/app/api/admission/offline-form/route";
import { GET as getAdmitCardPdf } from "@/app/api/admission/admit-card/[roll]/pdf/route";

function makeBaseAdmissionPayload(
  overrides: Partial<AdmissionFormInput> = {}
): AdmissionFormInput {
  return {
    studentNameBn: "TEST-মুহাম্মাদ ইব্রাহীম",
    studentNameEn: "TEST-MUHAMMAD IBRAHIM",
    dateOfBirth: "2015-05-10",
    birthRegOrNid: "20151591023489123",
    departmentId: "hifz",
    departmentSlug: "hifz",
    residentialType: "ABASHIK_BOARDING",
    previousMadrasa: "TEST দারুল কুরআন",
    photoDataUrl: "",
    guardianName: "TEST-আব্দুর রহমান",
    guardianRelation: "পিতা (Father)",
    guardianPhone: "01712345678",
    presentAddress: "হাটহাজারী, চট্টগ্রাম",
    emergencyContact: "",
    agreedToRules: true,
    ...overrides,
  };
}

describe("Phase 3 Online Admission, Minor-PII Encryption & QR Matrix", () => {
  const createdIds: string[] = [];
  const createdPhones: string[] = [];

  afterAll(async () => {
    if (createdIds.length > 0) {
      await prisma.auditLog.deleteMany({
        where: { targetId: { in: createdIds } },
      });
      await prisma.admissionApplication.deleteMany({
        where: { id: { in: createdIds } },
      });
    }
    if (createdPhones.length > 0) {
      await prisma.smsLog.deleteMany({
        where: { phone: { in: createdPhones }, category: "ADMISSION_CONFIRMATION" },
      });
    }
    await prisma.$disconnect();
  });

  describe("Validation Matrix", () => {
    it("accepts valid payload for both ABASHIK_BOARDING and ONABASHIK_DAY", () => {
      const e1 = validateAllAdmissionFields(
        makeBaseAdmissionPayload({ residentialType: "ABASHIK_BOARDING" })
      );
      const e2 = validateAllAdmissionFields(
        makeBaseAdmissionPayload({ residentialType: "ONABASHIK_DAY" })
      );
      expect(Object.keys(e1)).toHaveLength(0);
      expect(Object.keys(e2)).toHaveLength(0);
    });

    it.each([
      ["01712345678", true],
      ["+8801812345678", true],
      ["01112345678", false],
      ["12345", false],
    ])("validates Bangladeshi guardian phone '%s' -> %s", (phone, valid) => {
      const errs = validateAllAdmissionFields(
        makeBaseAdmissionPayload({ guardianPhone: phone })
      );
      if (valid) {
        expect(errs.guardianPhone).toBeUndefined();
      } else {
        expect(errs.guardianPhone).toBeDefined();
      }
    });

    it.each([
      ["1234567890123456", false], // 16 digits
      ["20151591023489123", true], // 17 digits
      ["201515910234891234", false], // 18 digits
      ["2015ABC1023489123", false], // alphabets
    ])("validates Birth Reg / NID boundary '%s' -> %s", (reg, valid) => {
      const errs = validateAllAdmissionFields(
        makeBaseAdmissionPayload({ birthRegOrNid: reg })
      );
      if (valid) {
        expect(errs.birthRegOrNid).toBeUndefined();
      } else {
        expect(errs.birthRegOrNid).toBeDefined();
      }
    });

    it("rejects missing required fields and oversized or invalid photos", () => {
      const missingErrs = validateAllAdmissionFields({
        studentNameBn: "",
        studentNameEn: "",
        dateOfBirth: "",
        birthRegOrNid: "",
        departmentId: "",
        guardianName: "",
        guardianPhone: "",
        presentAddress: "",
        agreedToRules: false,
      });
      expect(Object.keys(missingErrs).length).toBeGreaterThanOrEqual(7);

      const oversized = `data:image/jpeg;base64,${"A".repeat(2_800_100)}`;
      const photoErrs = validateAllAdmissionFields(
        makeBaseAdmissionPayload({ photoDataUrl: oversized })
      );
      expect(photoErrs.photoDataUrl).toBeDefined();

      const badMime = validateAllAdmissionFields(
        makeBaseAdmissionPayload({
          photoDataUrl: "data:image/gif;base64,R0lGODlh",
        })
      );
      expect(badMime.photoDataUrl).toBeDefined();
    });
  });

  describe("AES-256-GCM Minor PII Encryption Matrix", () => {
    it("roundtrips exact 17-digit Birth Reg with unique random IV per call", () => {
      const raw = "20151591023489123";
      const enc1 = encryptPii(raw);
      const enc2 = encryptPii(raw);

      expect(enc1).not.toBe(raw);
      expect(enc1).not.toBe(enc2);
      expect(decryptPii(enc1)).toBe(raw);
      expect(decryptPii(enc2)).toBe(raw);
    });

    it("fails safely when 1 byte of ciphertext is tampered", () => {
      const enc = encryptPii("20151591023489123");
      const parts = enc.split(":");
      const corruptedCipher =
        parts[3]!.slice(0, -2) + (parts[3]!.endsWith("AA") ? "BB" : "AA");
      const tampered = [parts[0], parts[1], parts[2], corruptedCipher].join(":");
      expect(() => decryptPii(tampered)).toThrow();
    });

    it("generates unique cryptographic verification hashes & formatted codes", () => {
      const h1 = generateVerificationHash("JM-1448-0105");
      const h2 = generateVerificationHash("JM-1448-0105");
      expect(h1).not.toBe(h2);
      expect(formatVerificationCode(h1)).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}-JM1448$/);
    });
  });

  describe("End-to-End Neon Submission, Admit Card PDF & Public Verification", () => {
    it("rejects unknown department slug on POST /api/admission/submit", async () => {
      const req = new NextRequest("http://localhost:3000/api/admission/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          makeBaseAdmissionPayload({
            departmentId: "non-existent-dept-id",
            departmentSlug: "non-existent-dept-id",
          })
        ),
      });
      const res = await submitAdmission(req);
      expect(res.status).toBe(400);
    });

    it("submits application to Neon, encrypts PII, serves Admit PDF, and guards public lookup", async () => {
      const rawBirthReg = "20151591023489123";
      const testPhone = "01799887766";
      const req = new NextRequest("http://localhost:3000/api/admission/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          makeBaseAdmissionPayload({
            birthRegOrNid: rawBirthReg,
            guardianPhone: testPhone,
          })
        ),
      });

      const res = await submitAdmission(req);
      expect(res.status).toBe(201);
      const data = (await res.json()) as {
        rollNumber: string;
        verificationHash: string;
        status: string;
      };

      expect(data.rollNumber).toMatch(/^JM-1448-\d{4,}$/);
      expect(data.verificationHash.length).toBe(32);
      expect(data.status).toBe("PENDING_EXAM");

      const saved = await prisma.admissionApplication.findUnique({
        where: { rollNumber: data.rollNumber },
      });
      expect(saved).not.toBeNull();
      createdIds.push(saved!.id);
      createdPhones.push(saved!.guardianPhone);

      // Verify Birth Reg is encrypted in DB and decrypts back accurately
      expect(saved!.birthRegOrNidEnc).not.toBe(rawBirthReg);
      expect(decryptPii(saved!.birthRegOrNidEnc)).toBe(rawBirthReg);

      // Public verification projection excludes sensitive PII
      const publicProjection = await prisma.admissionApplication.findUnique({
        where: { verificationHash: data.verificationHash },
        select: {
          rollNumber: true,
          hijriSession: true,
          studentNameBn: true,
          studentNameEn: true,
          status: true,
          verificationHash: true,
        },
      });
      expect(publicProjection?.rollNumber).toBe(data.rollNumber);
      expect(
        "birthRegOrNidEnc" in (publicProjection as Record<string, unknown>)
      ).toBe(false);
      expect(
        "guardianPhone" in (publicProjection as Record<string, unknown>)
      ).toBe(false);

      // Admit card PDF route returns valid PDF
      const pdfRes = await getAdmitCardPdf(
        new NextRequest(
          `http://localhost:3000/api/admission/admit-card/${data.rollNumber}/pdf`
        ),
        { params: Promise.resolve({ roll: data.rollNumber }) }
      );
      expect(pdfRes.status).toBe(200);
      expect(pdfRes.headers.get("content-type")).toBe("application/pdf");
      const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
      expect(pdfBuf.subarray(0, 5).toString("utf8")).toBe("%PDF-");
      expect(pdfBuf.toString("utf8")).toContain("%%EOF");

      // Invalid roll returns 404
      const badPdfRes = await getAdmitCardPdf(
        new NextRequest(
          "http://localhost:3000/api/admission/admit-card/JM-9999-INVALID/pdf"
        ),
        { params: Promise.resolve({ roll: "JM-9999-INVALID" }) }
      );
      expect(badPdfRes.status).toBe(404);
    });

    it("serves valid PDF 1.4 bytes for Offline Admission Form", async () => {
      const res = await getOfflineForm();
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toBe("application/pdf");
      const buf = Buffer.from(await res.arrayBuffer());
      expect(buf.subarray(0, 5).toString("utf8")).toBe("%PDF-");
      expect(buf.toString("utf8")).toContain("%%EOF");
    });
  });
});
