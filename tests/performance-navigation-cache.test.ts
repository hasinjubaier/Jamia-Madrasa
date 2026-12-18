import { afterAll, describe, expect, it, vi } from "vitest";
import prisma from "@/lib/prisma";
import {
  getCachedDarulIftaInitial,
  getCachedDepartments,
  getCachedDonationSummary,
  getCachedHomepageNotices,
  getCachedResultsMeta,
} from "@/lib/cache/public-queries";
import { shouldTriggerNavigationProgress } from "@/lib/navigation/route-click";

function containsRawDateInstance(value: unknown): boolean {
  if (value instanceof Date) return true;
  if (Array.isArray(value)) return value.some(containsRawDateInstance);
  if (value && typeof value === "object") {
    return Object.values(value).some(containsRawDateInstance);
  }
  return false;
}

describe("Performance Caching, Streaming Safety & Navigation Progress Matrix", () => {
  afterAll(async () => {
    vi.restoreAllMocks();
    await prisma.$disconnect();
  });

  // --------------------------------------------------------------------------
  // 1. Live Cached Query Execution + JSON Serialization Safety (No Raw Dates)
  // --------------------------------------------------------------------------
  it("executes all 5 public cached fetchers cleanly with plain JSON-serializable payloads", async () => {
    const [departments, notices, donationSummary, resultsMeta, darulIfta] =
      await Promise.all([
        getCachedDepartments(),
        getCachedHomepageNotices(),
        getCachedDonationSummary(),
        getCachedResultsMeta(),
        getCachedDarulIftaInitial(),
      ]);

    expect(departments.length).toBeGreaterThanOrEqual(4);
    expect(notices.length).toBeGreaterThanOrEqual(1);
    expect(typeof donationSummary.verifiedCount).toBe("number");
    expect(typeof donationSummary.totalVerifiedBdt).toBe("number");
    expect(resultsMeta.departments.length).toBeGreaterThanOrEqual(4);
    expect(resultsMeta.terms.length).toBeGreaterThanOrEqual(1);
    expect(darulIfta.items.length).toBeGreaterThanOrEqual(5);
    expect(darulIfta.totalCount).toBeGreaterThanOrEqual(5);

    const payloads = [
      departments,
      notices,
      donationSummary,
      resultsMeta,
      darulIfta,
    ];
    for (const payload of payloads) {
      expect(containsRawDateInstance(payload)).toBe(false);
      expect(JSON.parse(JSON.stringify(payload))).toEqual(payload);
    }
  }, 45_000);

  // --------------------------------------------------------------------------
  // 2. Graceful DB Outage Fallbacks (Zero Unhandled Exceptions)
  // --------------------------------------------------------------------------
  it("degrades gracefully with typed fallback payloads under transient DB failures", async () => {
    const deptSpy = vi
      .spyOn(prisma.department, "findMany")
      .mockRejectedValueOnce(new Error("Simulated Neon timeout"))
      .mockRejectedValueOnce(new Error("Simulated Neon timeout"));
    const noticeSpy = vi
      .spyOn(prisma.notice, "findMany")
      .mockRejectedValueOnce(new Error("Simulated Neon timeout"));
    const donationSpy = vi
      .spyOn(prisma.donation, "aggregate")
      .mockRejectedValueOnce(new Error("Simulated Neon timeout"));
    const fatwaSpy = vi
      .spyOn(prisma.fatwa, "findMany")
      .mockRejectedValueOnce(new Error("Simulated Neon timeout"));

    const [depts, notices, don, resMeta, ifta] = await Promise.all([
      getCachedDepartments(),
      getCachedHomepageNotices(),
      getCachedDonationSummary(),
      getCachedResultsMeta(),
      getCachedDarulIftaInitial(),
    ]);

    expect(depts.length).toBe(4);
    expect(notices.length).toBe(3);
    expect(don).toEqual({ verifiedCount: 0, totalVerifiedBdt: 0, byFund: [] });
    expect(resMeta.departments.length).toBe(4);
    expect(ifta).toEqual({
      items: [],
      totalCount: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
      query: "",
      category: null,
    });

    deptSpy.mockRestore();
    noticeSpy.mockRestore();
    donationSpy.mockRestore();
    fatwaSpy.mockRestore();
  });

  // --------------------------------------------------------------------------
  // 3. Strict Zero-PII & Maker-Checker Cache Security Audit
  // --------------------------------------------------------------------------
  it("ensures zero PII and zero unpublished Fatwa drafts exist in cached public outputs", async () => {
    const [donationSummary, resultsMeta, darulIfta] = await Promise.all([
      getCachedDonationSummary(),
      getCachedResultsMeta(),
      getCachedDarulIftaInitial(),
    ]);

    const donStr = JSON.stringify(donationSummary);
    expect(donStr).not.toContain("donorPhone");
    expect(donStr).not.toContain("donorEmail");
    expect(donStr).not.toContain("webhookPayload");
    expect(donStr).not.toContain("+880");

    const resStr = JSON.stringify(resultsMeta);
    expect(resStr).not.toContain("guardianPhone");
    expect(resStr).not.toContain("passwordHash");
    expect(resStr).not.toContain("birthRegOrNidEnc");
    expect(resStr).not.toContain("@example.com");
    expect(resStr).not.toContain("+880");

    const iftaStr = JSON.stringify(darulIfta);
    expect(iftaStr).not.toContain("askerPhone");
    expect(iftaStr).not.toContain("+880");
    // Seeded drafts/incoming/revision fatwas must NEVER enter archive cache
    const numbers = darulIfta.items.map((i) => i.fatwaNumber);
    expect(numbers).not.toContain("FTW-1448-0104");
    expect(numbers).not.toContain("FTW-1448-0108");
    expect(numbers).not.toContain("FTW-1448-0109");
  }, 45_000);

  // --------------------------------------------------------------------------
  // 4. Navigation Progress Bar Route-Click Trigger Matrix
  // --------------------------------------------------------------------------
  it("accurately distinguishes internal route transitions from hashes, downloads, external links & modifiers", () => {
    // Valid internal route clicks -> MUST trigger progress bar (true)
    const shouldTriggerCases = [
      { href: "/departments", currentPathname: "/" },
      { href: "/darul-ifta", currentPathname: "/about" },
      { href: "/results?roll=JM-HIFZ-101", currentPathname: "/results" },
      { href: "/darul-ifta/1448-032", currentPathname: "/darul-ifta" },
      { href: "/about", currentPathname: "/donation", target: "_self" },
    ];
    for (const c of shouldTriggerCases) {
      expect(shouldTriggerNavigationProgress(c)).toBe(true);
    }

    // Non-navigation clicks -> MUST NOT trigger progress bar (false)
    const shouldIgnoreCases = [
      { href: "#ask-question", currentPathname: "/darul-ifta" },
      { href: "/departments#hifz", currentPathname: "/departments" },
      { href: "/darul-ifta", currentPathname: "/darul-ifta" },
      { href: "https://google.com", currentPathname: "/" },
      { href: "http://example.org/test", currentPathname: "/" },
      { href: "/api/darul-ifta/1448-032/pdf", currentPathname: "/darul-ifta/1448-032" },
      { href: "/api/donation/audit-report", currentPathname: "/donation" },
      { href: "/results", currentPathname: "/", hasDownloadAttr: true },
      { href: "/departments", currentPathname: "/", target: "_blank" },
      { href: "/departments", currentPathname: "/", metaKey: true },
      { href: "/departments", currentPathname: "/", ctrlKey: true },
      { href: "/departments", currentPathname: "/", shiftKey: true },
      { href: "/departments", currentPathname: "/", altKey: true },
      { href: "/departments", currentPathname: "/", button: 1 },
      { href: "mailto:info@jamiamadrasa.edu.bd", currentPathname: "/" },
      { href: "tel:+8801712345678", currentPathname: "/" },
      { href: null, currentPathname: "/" },
    ];
    for (const c of shouldIgnoreCases) {
      expect(shouldTriggerNavigationProgress(c)).toBe(false);
    }
  });
});
