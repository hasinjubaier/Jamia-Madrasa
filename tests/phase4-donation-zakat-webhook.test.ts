import { afterAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import {
  amountToWordsBdt,
  calculateZakat,
  NISAB_THRESHOLD_BDT,
} from "@/lib/zakat";
import {
  type DonationFormInput,
  maskPhonePublic,
  ONLINE_PAYMENT_CHANNELS,
  SHARIAH_FUND_TYPES,
  validateDonationInput,
} from "@/lib/validation/donation";
import {
  signWebhookRawBody,
  type WebhookPayload,
} from "@/lib/payments/adapter";
import { POST as initiateDonation } from "@/app/api/donation/initiate/route";
import { POST as donationWebhook } from "@/app/api/donation/webhook/route";
import { GET as getDonationReceiptPdf } from "@/app/api/donation/receipt/[trxId]/pdf/route";
import { GET as getAuditReportPdf } from "@/app/api/donation/audit-report/route";

describe("Phase 4 Donation, Zakat Calculator, HMAC Webhook & Shariah Matrix", () => {
  const createdDonationIds: string[] = [];
  const createdPhones: string[] = [];

  afterAll(async () => {
    if (createdDonationIds.length > 0) {
      await prisma.auditLog.deleteMany({
        where: { targetId: { in: createdDonationIds } },
      });
      await prisma.donation.deleteMany({
        where: { id: { in: createdDonationIds } },
      });
    }
    if (createdPhones.length > 0) {
      await prisma.smsLog.deleteMany({
        where: { phone: { in: createdPhones }, category: "DONATION_RECEIPT" },
      });
    }
    await prisma.$disconnect();
  });

  // --------------------------------------------------------------------------
  // 1. Zakat Calculator Exhaustive Matrix
  // --------------------------------------------------------------------------
  describe("Zakat Calculator & BDT Words Engine", () => {
    it("returns 0 payable for all zeros and wealth below Nisab", () => {
      const zero = calculateZakat({
        cashAndBank: 0,
        goldAndSilver: 0,
        businessAssets: 0,
        debts: 0,
      });
      expect(zero.payableZakatBdt).toBe(0);
      expect(zero.isEligible).toBe(false);

      const belowNisab = calculateZakat({
        cashAndBank: NISAB_THRESHOLD_BDT - 1,
        goldAndSilver: 0,
        businessAssets: 0,
        debts: 0,
      });
      expect(belowNisab.payableZakatBdt).toBe(0);
      expect(belowNisab.isEligible).toBe(false);
    });

    it("calculates exact 2.5% when net wealth equals Nisab or is large", () => {
      const atNisab = calculateZakat({
        cashAndBank: NISAB_THRESHOLD_BDT,
        goldAndSilver: 0,
        businessAssets: 0,
        debts: 0,
      });
      expect(atNisab.isEligible).toBe(true);
      expect(atNisab.payableZakatBdt).toBe(
        Math.round(NISAB_THRESHOLD_BDT * 0.025)
      );

      const large = calculateZakat({
        cashAndBank: 400_000,
        goldAndSilver: 100_000,
        businessAssets: 50_000,
        debts: 50_000,
      });
      expect(large.netZakatableWealth).toBe(500_000);
      expect(large.payableZakatBdt).toBe(12_500);
    });

    it("clamps net wealth to 0 when debts exceed assets and sanitizes NaN/negative/Infinity", () => {
      const debtHeavy = calculateZakat({
        cashAndBank: 100_000,
        goldAndSilver: 0,
        businessAssets: 0,
        debts: 250_000,
      });
      expect(debtHeavy.netZakatableWealth).toBe(0);
      expect(debtHeavy.payableZakatBdt).toBe(0);
      expect(debtHeavy.isEligible).toBe(false);

      const malformed = calculateZakat({
        cashAndBank: Number.NaN,
        goldAndSilver: -5000,
        businessAssets: Number.POSITIVE_INFINITY,
        debts: -200,
      });
      expect(Number.isNaN(malformed.payableZakatBdt)).toBe(false);
      expect(malformed.payableZakatBdt).toBe(0);
    });

    it.each([
      [500, "পাঁচ শত টাকা মাত্র", "Five Hundred Taka Only"],
      [3000, "তিন হাজার টাকা মাত্র", "Three Thousand Taka Only"],
      [12500, "বারো হাজার পাঁচ শত টাকা মাত্র", "Twelve Thousand Five Hundred Taka Only"],
      [100000, "এক লক্ষ টাকা মাত্র", "One Lakh Taka Only"],
    ])("formats BDT %i into Bangla & English words", (amount, bn, en) => {
      const words = amountToWordsBdt(amount);
      expect(words.bn).toBe(bn);
      expect(words.en).toBe(en);
    });
  });

  // --------------------------------------------------------------------------
  // 2. Donation Input Validation Matrix (4x4 Combinations + Boundaries)
  // --------------------------------------------------------------------------
  describe("Donation Validation & Phone Masking Matrix", () => {
    const all16Combos = SHARIAH_FUND_TYPES.flatMap((fundType) =>
      ONLINE_PAYMENT_CHANNELS.map((channel) => [fundType, channel] as const)
    );

    it.each(all16Combos)(
      "validates combination fundType=%s x channel=%s",
      (fundType, channel) => {
        const errs = validateDonationInput({
          fundType,
          channel,
          amountBdt: 3000,
          donorName: "TEST-মুহাম্মাদ আলী",
          donorPhone: "01712345678",
          donorEmail: "donor@example.com",
          smsReceiptSent: true,
        });
        expect(Object.keys(errs)).toHaveLength(0);
      }
    );

    it.each([
      [0, false],
      [-100, false],
      [9, false],
      [10, true],
      [3000, true],
      [5000000, true],
      [5000001, false],
      [Number.NaN, false],
    ])("validates amount boundary %s -> %s", (amountBdt, valid) => {
      const errs = validateDonationInput({
        fundType: "LILLAH_BOARDING",
        channel: "BKASH",
        amountBdt,
        donorName: "TEST-হাসান",
        donorPhone: "01712345678",
        smsReceiptSent: true,
      });
      if (valid) {
        expect(errs.amountBdt).toBeUndefined();
      } else {
        expect(errs.amountBdt).toBeDefined();
      }
    });

    it.each([
      ["01712345678", true],
      ["+8801912345678", true],
      ["8801612345678", true],
      ["01212345678", false],
      ["0171234", false],
    ])("validates BD mobile '%s' -> %s", (donorPhone, valid) => {
      const errs = validateDonationInput({
        fundType: "LILLAH_BOARDING",
        channel: "NAGAD",
        amountBdt: 1000,
        donorName: "TEST-দাতা",
        donorPhone,
        smsReceiptSent: true,
      });
      if (valid) {
        expect(errs.donorPhone).toBeUndefined();
      } else {
        expect(errs.donorPhone).toBeDefined();
      }
    });

    it.each([
      ["", true],
      [undefined, true],
      ["donor@example.com", true],
      ["invalid-email", false],
    ])("validates optional donorEmail '%s' -> %s", (donorEmail, valid) => {
      const errs = validateDonationInput({
        fundType: "GENERAL_SADAQAH",
        channel: "ROCKET",
        amountBdt: 500,
        donorName: "TEST-দাতা",
        donorPhone: "01712345678",
        donorEmail,
        smsReceiptSent: false,
      });
      if (valid) {
        expect(errs.donorEmail).toBeUndefined();
      } else {
        expect(errs.donorEmail).toBeDefined();
      }
    });

    it("masks public donor phone digits cleanly", () => {
      expect(maskPhonePublic("+880 1712-345678")).toBe("+880 1712-XXXXXX");
      expect(maskPhonePublic("01819223344")).toBe("+880 1819-XXXXXX");
    });
  });

  // --------------------------------------------------------------------------
  // 3. Payment Initiation, Signed Webhook Security, Idempotency & PDFs
  // --------------------------------------------------------------------------
  describe("Payment Initiation, Webhook HMAC Security & Shariah Separation", () => {
    async function callInitiate(overrides: Partial<DonationFormInput> = {}) {
      const payload: DonationFormInput = {
        fundType: "LILLAH_BOARDING",
        amountBdt: 3000,
        donorName: "TEST-মুহাম্মাদ হাসান",
        donorPhone: "01788776655",
        donorEmail: "test-donor@example.com",
        channel: "BKASH",
        smsReceiptSent: true,
        ...overrides,
      };

      const req = new NextRequest("http://localhost:3000/api/donation/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const res = await initiateDonation(req);
      const data = (await res.json()) as {
        receiptNo: string;
        verificationHash: string;
        status: string;
      };
      return { res, data };
    }

    it("enforces HMAC security, tamper rejection, idempotency, SMS logging & PDF download", async () => {
      const testPhone = "+8801788001122";
      createdPhones.push(testPhone);

      const { res: initRes, data: initData } = await callInitiate({
        donorPhone: "01788001122",
        amountBdt: 3000,
        fundType: "LILLAH_BOARDING",
        channel: "BKASH",
        smsReceiptSent: true,
      });

      expect(initRes.status).toBe(201);
      expect(initData.status).toBe("INITIATED");
      expect(initData.receiptNo).toMatch(/^JM-DON-1448-\d{4,}$/);

      const row = await prisma.donation.findUnique({
        where: { receiptNo: initData.receiptNo },
      });
      expect(row).not.toBeNull();
      createdDonationIds.push(row!.id);

      const trxId = `BKXTEST${Date.now()}`;
      const validWebhookPayload: WebhookPayload = {
        receiptNo: initData.receiptNo,
        gatewayTrxId: trxId,
        amountBdt: 3000,
        channel: "BKASH",
        status: "SUCCESS",
        timestamp: new Date().toISOString(),
      };
      const rawBody = JSON.stringify(validWebhookPayload);

      // 1) Missing signature -> 401
      const noSigRes = await donationWebhook(
        new NextRequest("http://localhost:3000/api/donation/webhook", {
          method: "POST",
          body: rawBody,
        })
      );
      expect(noSigRes.status).toBe(401);

      // 2) Forged signature -> 401
      const badSigRes = await donationWebhook(
        new NextRequest("http://localhost:3000/api/donation/webhook", {
          method: "POST",
          headers: { "x-jamia-signature": "a".repeat(64) },
          body: rawBody,
        })
      );
      expect(badSigRes.status).toBe(401);

      // 3) Valid signature BUT tampered amount -> 400
      const tamperedRaw = JSON.stringify({
        ...validWebhookPayload,
        amountBdt: 30000,
      });
      const tamperRes = await donationWebhook(
        new NextRequest("http://localhost:3000/api/donation/webhook", {
          method: "POST",
          headers: { "x-jamia-signature": signWebhookRawBody(tamperedRaw) },
          body: tamperedRaw,
        })
      );
      expect(tamperRes.status).toBe(400);

      // Ensure DB is still INITIATED after failed/tampered attempts
      const stillInitiated = await prisma.donation.findUnique({
        where: { id: row!.id },
      });
      expect(stillInitiated?.status).toBe("INITIATED");

      // 4) Valid signature + exact amount + SUCCESS -> 200 AUTO_VERIFIED + 1 SmsLog
      const validSig = signWebhookRawBody(rawBody);
      const okRes = await donationWebhook(
        new NextRequest("http://localhost:3000/api/donation/webhook", {
          method: "POST",
          headers: { "x-jamia-signature": validSig },
          body: rawBody,
        })
      );
      expect(okRes.status).toBe(200);
      const okBody = (await okRes.json()) as {
        status: string;
        gatewayTrxId: string;
      };
      expect(okBody.status).toBe("AUTO_VERIFIED");
      expect(okBody.gatewayTrxId).toBe(trxId);

      // 5) Duplicate webhook replay -> 200 idempotent, still exactly 1 SmsLog
      const replayRes = await donationWebhook(
        new NextRequest("http://localhost:3000/api/donation/webhook", {
          method: "POST",
          headers: { "x-jamia-signature": validSig },
          body: rawBody,
        })
      );
      expect(replayRes.status).toBe(200);
      const replayBody = (await replayRes.json()) as { idempotent?: boolean };
      expect(replayBody.idempotent).toBe(true);

      const smsCount = await prisma.smsLog.count({
        where: {
          phone: testPhone,
          category: "DONATION_RECEIPT",
          message: { contains: initData.receiptNo },
        },
      });
      expect(smsCount).toBe(1);

      // 6) Verified Receipt PDF -> 200 valid PDF
      const pdfRes = await getDonationReceiptPdf(
        new NextRequest(
          `http://localhost:3000/api/donation/receipt/${trxId}/pdf`
        ),
        { params: Promise.resolve({ trxId }) }
      );
      expect(pdfRes.status).toBe(200);
      expect(pdfRes.headers.get("content-type")).toBe("application/pdf");
      const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
      expect(pdfBuf.subarray(0, 5).toString("utf8")).toBe("%PDF-");
      expect(pdfBuf.toString("utf8")).toContain("%%EOF");
    });

    it("skips SmsLog when smsReceiptSent is false", async () => {
      const noSmsPhone = "+8801788002233";
      createdPhones.push(noSmsPhone);

      const { data: initData } = await callInitiate({
        donorPhone: "01788002233",
        amountBdt: 12500,
        fundType: "ZAKAT_FITRAH_TAMLIK",
        channel: "NAGAD",
        smsReceiptSent: false,
      });

      const saved = await prisma.donation.findUnique({
        where: { receiptNo: initData.receiptNo },
      });
      createdDonationIds.push(saved!.id);

      const trxId = `NGDTEST${Date.now()}`;
      const rawBody = JSON.stringify({
        receiptNo: initData.receiptNo,
        gatewayTrxId: trxId,
        amountBdt: 12500,
        channel: "NAGAD",
        status: "SUCCESS",
        timestamp: new Date().toISOString(),
      } satisfies WebhookPayload);

      const res = await donationWebhook(
        new NextRequest("http://localhost:3000/api/donation/webhook", {
          method: "POST",
          headers: { "x-jamia-signature": signWebhookRawBody(rawBody) },
          body: rawBody,
        })
      );
      expect(res.status).toBe(200);

      const smsCount = await prisma.smsLog.count({
        where: {
          phone: noSmsPhone,
          category: "DONATION_RECEIPT",
          message: { contains: initData.receiptNo },
        },
      });
      expect(smsCount).toBe(0);
    });

    it("handles FAILED webhook and rejects PDF download for failed/non-existent TrxID", async () => {
      const { data: initData } = await callInitiate({
        donorPhone: "01788003344",
        amountBdt: 1000,
        fundType: "MOSQUE_CONSTRUCTION",
        channel: "ROCKET",
        smsReceiptSent: false,
      });

      const saved = await prisma.donation.findUnique({
        where: { receiptNo: initData.receiptNo },
      });
      createdDonationIds.push(saved!.id);

      const failedTrxId = `RKTFAIL${Date.now()}`;
      const rawBody = JSON.stringify({
        receiptNo: initData.receiptNo,
        gatewayTrxId: failedTrxId,
        amountBdt: 1000,
        channel: "ROCKET",
        status: "FAILED",
        timestamp: new Date().toISOString(),
      } satisfies WebhookPayload);

      const res = await donationWebhook(
        new NextRequest("http://localhost:3000/api/donation/webhook", {
          method: "POST",
          headers: { "x-jamia-signature": signWebhookRawBody(rawBody) },
          body: rawBody,
        })
      );
      expect(res.status).toBe(200);

      const updated = await prisma.donation.findUnique({
        where: { id: saved!.id },
      });
      expect(updated?.status).toBe("FAILED");

      const failedPdfRes = await getDonationReceiptPdf(
        new NextRequest(
          `http://localhost:3000/api/donation/receipt/${failedTrxId}/pdf`
        ),
        { params: Promise.resolve({ trxId: failedTrxId }) }
      );
      expect(failedPdfRes.status).toBe(404);

      const missingPdfRes = await getDonationReceiptPdf(
        new NextRequest(
          "http://localhost:3000/api/donation/receipt/NON-EXISTENT-TRX/pdf"
        ),
        { params: Promise.resolve({ trxId: "NON-EXISTENT-TRX" }) }
      );
      expect(missingPdfRes.status).toBe(404);
    });

    it("enforces Shariah Fund Isolation across created test donations and serves Audit Report PDF", async () => {
      const grouped = await prisma.donation.groupBy({
        by: ["fundType"],
        where: { id: { in: createdDonationIds }, status: "AUTO_VERIFIED" },
        _sum: { amountBdt: true },
      });

      const byFund = new Map(
        grouped.map((g) => [g.fundType, g._sum.amountBdt ?? 0])
      );
      expect(byFund.get("LILLAH_BOARDING")).toBe(3000);
      expect(byFund.get("ZAKAT_FITRAH_TAMLIK")).toBe(12500);
      expect(byFund.get("MOSQUE_CONSTRUCTION") ?? 0).toBe(0);

      const auditRes = await getAuditReportPdf();
      expect(auditRes.status).toBe(200);
      expect(auditRes.headers.get("content-type")).toBe("application/pdf");
      const buf = Buffer.from(await auditRes.arrayBuffer());
      expect(buf.subarray(0, 5).toString("utf8")).toBe("%PDF-");
      expect(buf.toString("utf8")).toContain("%%EOF");
    });
  });
});
