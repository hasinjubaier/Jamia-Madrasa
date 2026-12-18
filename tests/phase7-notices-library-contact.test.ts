import { NextRequest } from "next/server";
import { afterAll, describe, expect, it } from "vitest";
import prisma from "@/lib/prisma";
import {
  filterNoticesByCategory,
  getNoticesAndDigitalLibrary,
  isNewNotice,
  NOTICE_CATEGORIES,
  resolveNoticeCategoryFilter,
  sortNoticesPinnedFirst,
} from "@/lib/notices/queries";
import {
  buildPrivacyEnhancedEmbedUrl,
  extractDurationLabel,
  extractFileSizeLabel,
  extractYouTubeVideoId,
  partitionLibraryItems,
} from "@/lib/library/media";
import {
  CONTACT_DEPARTMENTS,
  resolveContactDepartment,
  validateContactInquiry,
} from "@/lib/validation/contact";
import { sanitizeBidiAndControlChars } from "@/lib/validation/darul-ifta";
import { POST as submitContactRoute } from "@/app/api/contact/route";
import { GET as getNoticePdfRoute } from "@/app/api/notices/[id]/pdf/route";
import { GET as getLibraryPdfRoute } from "@/app/api/library/[id]/pdf/route";

function repeatWords(word: string, count: number): string {
  return Array.from({ length: count }, () => word).join(" ");
}

describe("Phase 7 Exhaustive Real-World Matrix: Notices, Digital Library, Contact & Compliance", () => {
  const createdReferenceCodes: string[] = [];
  const testPhones = new Set<string>();

  afterAll(async () => {
    try {
      await Promise.all([
        prisma.auditLog.deleteMany({
          where: {
            OR: [
              { targetId: { in: createdReferenceCodes } },
              { targetId: { startsWith: "TEST-INQ-" } },
            ],
          },
        }),
        prisma.smsLog.deleteMany({
          where: {
            OR: [
              { phone: { in: Array.from(testPhones) } },
              { message: { contains: "TEST-INQ-" } },
            ],
          },
        }),
      ]);
    } finally {
      await prisma.$disconnect();
    }
  }, 60_000);

  // --------------------------------------------------------------------------
  // Suite 7A: Notice Category Filtering, Pinned Sorting & Badge Boundaries
  // --------------------------------------------------------------------------
  it("Suite 7A: filters categories, prioritizes pinned sorting & enforces 14-day NEW boundary", () => {
    for (const cat of NOTICE_CATEGORIES) {
      expect(resolveNoticeCategoryFilter(cat.key)).toBe(cat.key);
      expect(resolveNoticeCategoryFilter(cat.labelBn)).toBe(cat.key);
      expect(resolveNoticeCategoryFilter(cat.labelEn)).toBe(cat.key);
      for (const alias of cat.aliases) {
        expect(resolveNoticeCategoryFilter(alias)).toBe(cat.key);
      }
    }
    expect(resolveNoticeCategoryFilter("non-existent-category")).toBe("ALL");
    expect(resolveNoticeCategoryFilter("")).toBe("ALL");

    const sampleNotices = [
      {
        id: "old-unpinned",
        category: "সাধারণ বিজ্ঞপ্তি",
        isPinned: false,
        publishedAt: new Date("2026-10-01T00:00:00Z"),
      },
      {
        id: "old-pinned",
        category: "ভর্তি ও পরীক্ষা",
        isPinned: true,
        publishedAt: new Date("2026-11-01T00:00:00Z"),
      },
      {
        id: "new-unpinned",
        category: "বার্ষিক মাহফিল",
        isPinned: false,
        publishedAt: new Date("2026-12-17T00:00:00Z"),
      },
      {
        id: "new-pinned",
        category: "রমজান ও ছুটি",
        isPinned: true,
        publishedAt: new Date("2026-12-18T00:00:00Z"),
      },
    ];

    const sorted = sortNoticesPinnedFirst(sampleNotices);
    expect(sorted.map((n) => n.id)).toEqual([
      "new-pinned",
      "old-pinned",
      "new-unpinned",
      "old-unpinned",
    ]);

    expect(filterNoticesByCategory(sorted, "ALL").length).toBe(4);
    expect(filterNoticesByCategory(sorted, "ADMISSION_EXAM").map((n) => n.id)).toEqual([
      "old-pinned",
    ]);
    expect(filterNoticesByCategory(sorted, "রমজান ও ছুটি").map((n) => n.id)).toEqual([
      "new-pinned",
    ]);
    expect(filterNoticesByCategory(sorted, "ANNUAL_MAHFIL").map((n) => n.id)).toEqual([
      "new-unpinned",
    ]);

    // 14-day NEW badge boundaries
    const ref = new Date("2026-12-18T12:00:00Z");
    expect(isNewNotice(new Date("2026-12-18T12:00:00Z"), ref)).toBe(true);
    expect(isNewNotice(new Date("2026-12-04T12:00:00Z"), ref)).toBe(true); // Exact 14 days
    expect(isNewNotice(new Date("2026-12-03T11:59:59Z"), ref)).toBe(false); // 15+ days
    expect(isNewNotice("invalid-date-string", ref)).toBe(false);
  });

  // --------------------------------------------------------------------------
  // Suite 7B: YouTube Facade URL Parser & Embed Security Matrix
  // --------------------------------------------------------------------------
  it("Suite 7B: parses valid YouTube formats cleanly & strictly blocks malicious URLs", () => {
    const validUrls = [
      "https://www.youtube.com/watch?v=9bZkp7q19f0",
      "https://youtu.be/9bZkp7q19f0?t=42",
      "https://www.youtube.com/embed/9bZkp7q19f0",
      "https://m.youtube.com/watch?v=9bZkp7q19f0&list=PL123",
      "9bZkp7q19f0",
    ];
    for (const u of validUrls) {
      expect(extractYouTubeVideoId(u)).toBe("9bZkp7q19f0");
      expect(buildPrivacyEnhancedEmbedUrl(u)).toBe(
        "https://www.youtube-nocookie.com/embed/9bZkp7q19f0?rel=0&modestbranding=1"
      );
    }

    const maliciousOrInvalid = [
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "https://evil.com/watch?v=9bZkp7q19f0",
      "https://youtube.com.evil.com/watch?v=9bZkp7q19f0",
      "<script>alert(1)</script>",
      "shortId",
      "toolongvideoid12345",
      "",
      null,
      undefined,
    ];
    for (const bad of maliciousOrInvalid) {
      expect(extractYouTubeVideoId(bad)).toBeNull();
      expect(buildPrivacyEnhancedEmbedUrl(bad)).toBeNull();
    }

    expect(extractFileSizeLabel("PDF • 4.2 MB")).toBe("4.2 MB");
    expect(extractDurationLabel("42:15")).toBe("42:15");

    const partitioned = partitionLibraryItems([
      {
        id: "k1",
        type: "KITAB_PDF",
        titleBn: "সহীহ বুখারী",
        authorOrSpeaker: "ইমাম বুখারী",
        resourceUrl: "/library/bukhari.pdf",
        metaLabel: "PDF • 4.2 MB",
      },
      {
        id: "v1",
        type: "YOUTUBE_BAYAN",
        titleBn: "বয়ান ১",
        authorOrSpeaker: "মুফতি সাহেব",
        resourceUrl: "https://youtu.be/kJQP7kiw5Fk",
        metaLabel: "35:20",
      },
      {
        id: "v-malicious",
        type: "YOUTUBE_BAYAN",
        titleBn: "XSS Attempt",
        authorOrSpeaker: "Bad",
        resourceUrl: "javascript:alert(1)",
        metaLabel: "10:00",
      },
    ]);
    expect(partitioned.kitabs.map((k) => k.id)).toEqual(["k1"]);
    expect(partitioned.bayans.map((b) => b.id)).toEqual(["v1"]);
    expect(partitioned.bayans[0]?.embedUrl).toContain("youtube-nocookie.com/embed/kJQP7kiw5Fk");
  });

  // --------------------------------------------------------------------------
  // Suite 7C: Contact Inquiry Validation, Word Counter & Anti-Spam Matrix
  // --------------------------------------------------------------------------
  it("Suite 7C: verifies 500-word boundaries, BD carriers x 4 formats, email/dept checks & honeypot", () => {
    const wordCases = [
      { count: 0, expected: false },
      { count: 1, expected: true },
      { count: 499, expected: true },
      { count: 500, expected: true },
      { count: 501, expected: false },
    ];
    for (const c of wordCases) {
      const msg = c.count === 0 ? "  \n\t " : repeatWords("বার্তা", c.count);
      const res = validateContactInquiry({
        name: "মোঃ রাশেদ",
        phone: "01712345678",
        department: "ADMISSION_GENERAL",
        message: msg,
      });
      expect(res.valid).toBe(c.expected);
    }

    // All 7 BD prefixes × 4 formats
    const prefixes = ["013", "014", "015", "016", "017", "018", "019"];
    for (const p of prefixes) {
      for (const fmt of [
        `${p}12345678`,
        `88${p}12345678`,
        `+88${p}12345678`,
        `+880 ${p.slice(1)}12-345678`,
      ]) {
        const res = validateContactInquiry({
          name: "মোঃ করিম",
          phone: fmt,
          department: "LILLAH_ZAKAT",
          message: "তথ্য জানতে চাই",
        });
        expect(res.valid).toBe(true);
      }
    }

    for (const badPhone of ["01012345678", "01112345678", "01212345678", "017123", "abc"]) {
      const res = validateContactInquiry({
        name: "মোঃ করিম",
        phone: badPhone,
        department: "BOARDING",
        message: "তথ্য",
      });
      expect(res.valid).toBe(false);
    }

    // Email & Departments
    expect(
      validateContactInquiry({
        name: "আব্দুল্লাহ",
        phone: "01712345678",
        email: "",
        department: "DARUL_IFTA",
        message: "বিস্তারিত বার্তা",
      }).valid
    ).toBe(true);
    expect(
      validateContactInquiry({
        name: "আব্দুল্লাহ",
        phone: "01712345678",
        email: "bad-email",
        department: "DARUL_IFTA",
        message: "বিস্তারিত বার্তা",
      }).valid
    ).toBe(false);

    for (const dept of CONTACT_DEPARTMENTS) {
      expect(resolveContactDepartment(dept.key)?.key).toBe(dept.key);
      expect(resolveContactDepartment(dept.labelBn)?.key).toBe(dept.key);
    }
    expect(resolveContactDepartment("unknown'; DROP TABLE--")).toBeNull();

    // Security & Honeypot
    const bot = validateContactInquiry({
      name: "Spam Bot",
      phone: "01712345678",
      department: "ADMIN_COMPLAINT",
      message: "Buy cheap links",
      honeypot: "https://spam-site.example",
    });
    expect(bot.valid).toBe(false);
    expect(bot.isBotSpam).toBe(true);

    for (const attack of ["' OR 1=1--", "<img src=x onerror=alert(1)>", "abc\x00def"]) {
      expect(
        validateContactInquiry({
          name: "User",
          phone: "01712345678",
          department: "BOARDING",
          message: attack,
        }).valid
      ).toBe(false);
    }

    const rlo = sanitizeBidiAndControlChars("বার্তা \u202Eexe.pdf\u202C");
    expect(rlo).not.toMatch(/[\u202A-\u202E\u2066-\u2069]/);
  });

  // --------------------------------------------------------------------------
  // Suite 7D: Live Neon Notice & DigitalLibraryItem Integration
  // --------------------------------------------------------------------------
  it("Suite 7D: loads live Neon seeded notices, Kitab PDFs & Bayan embeds in exact order", async () => {
    const data = await getNoticesAndDigitalLibrary();

    expect(data.notices.length).toBeGreaterThanOrEqual(4);
    const firstNonPinnedIdx = data.notices.findIndex((n) => !n.isPinned);
    const lastPinnedIdx = data.notices.reduce(
      (acc, n, i) => (n.isPinned ? i : acc),
      -1
    );
    if (firstNonPinnedIdx !== -1 && lastPinnedIdx !== -1) {
      expect(lastPinnedIdx).toBeLessThan(firstNonPinnedIdx);
    }

    expect(filterNoticesByCategory(data.notices, "ADMISSION_EXAM").length).toBeGreaterThanOrEqual(1);
    expect(filterNoticesByCategory(data.notices, "ANNUAL_MAHFIL").length).toBeGreaterThanOrEqual(1);
    expect(filterNoticesByCategory(data.notices, "RAMADAN_HOLIDAY").length).toBeGreaterThanOrEqual(1);

    expect(data.kitabs.length).toBeGreaterThanOrEqual(3);
    expect(data.bayans.length).toBeGreaterThanOrEqual(2);
    for (const bayan of data.bayans) {
      expect(bayan.youtubeId).toMatch(/^[A-Za-z0-9_-]{11}$/);
      expect(bayan.embedUrl).toContain("https://www.youtube-nocookie.com/embed/");
    }
  }, 45_000);

  // --------------------------------------------------------------------------
  // Suite 7E: Live Neon POST /api/contact Lifecycle & Honeypot Defense
  // --------------------------------------------------------------------------
  it("Suite 7E: persists valid Contact inquiries + SmsLog in Neon & blocks invalid/bot requests", async () => {
    const p1 = "+8801777665544";
    const p2 = "+8801877665544";
    testPhones.add(p1);
    testPhones.add(p2);

    const reqWithEmail = new NextRequest("http://localhost:3000/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "TEST-মুহাম্মাদ ইব্রাহিম",
        phone: p1,
        email: "ibrahim@example.com",
        department: "ADMISSION_GENERAL",
        message: "TEST-নূরানী বিভাগে ভর্তির তারিখ জানতে চাচ্ছি।",
      }),
    });

    const reqNoEmail = new NextRequest("http://localhost:3000/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "TEST-আব্দুর রহিম",
        phone: p2,
        department: "LILLAH_ZAKAT",
        message: "TEST-লিল্লাহ বোর্ডিং সম্পর্কে তথ্য প্রয়োজন।",
      }),
    });

    const reqBot = new NextRequest("http://localhost:3000/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "TEST-SpamBot",
        phone: p1,
        department: "BOARDING",
        message: "TEST-Spam content",
        website: "http://bot-link.example",
      }),
    });

    const reqBad = new NextRequest("http://localhost:3000/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "TEST-Invalid",
        phone: "01112345678",
        email: "not-an-email",
        department: "UNKNOWN_DEPT",
        message: repeatWords("শব্দ", 501),
      }),
    });

    const [res1, res2, resBot, resBad] = await Promise.all([
      submitContactRoute(reqWithEmail),
      submitContactRoute(reqNoEmail),
      submitContactRoute(reqBot),
      submitContactRoute(reqBad),
    ]);

    expect(res1.status).toBe(201);
    const j1 = await res1.json();
    expect(j1.ok).toBe(true);
    expect(j1.referenceCode).toMatch(/^TEST-INQ-1448-\d{4}$/);
    expect(JSON.stringify(j1)).not.toContain("DATABASE_URL");
    createdReferenceCodes.push(j1.referenceCode);

    expect(res2.status).toBe(201);
    const j2 = await res2.json();
    expect(j2.ok).toBe(true);
    createdReferenceCodes.push(j2.referenceCode);

    expect(resBot.status).toBe(400);
    expect(resBad.status).toBe(400);

    const [auditSaved, smsSaved, botSaved] = await Promise.all([
      prisma.auditLog.findFirst({ where: { targetId: j1.referenceCode } }),
      prisma.smsLog.count({ where: { phone: p1, category: "CONTACT_INQUIRY" } }),
      prisma.auditLog.findFirst({
        where: { metadata: { path: ["senderName"], equals: "TEST-SpamBot" } },
      }),
    ]);

    expect(auditSaved).not.toBeNull();
    expect(smsSaved).toBeGreaterThanOrEqual(1);
    expect(botSaved).toBeNull();
  }, 60_000);

  // --------------------------------------------------------------------------
  // Suite 7F: Notice PDF & Digital Kutubkhana PDF Binary Verification
  // --------------------------------------------------------------------------
  it("Suite 7F: serves valid %PDF- binaries for Neon notices & Kitabs and 404s invalid/video IDs", async () => {
    const data = await getNoticesAndDigitalLibrary();
    const firstNotice = data.notices[0];
    const firstKitab = data.kitabs[0];
    const firstBayan = data.bayans[0];

    expect(firstNotice).toBeDefined();
    expect(firstKitab).toBeDefined();
    expect(firstBayan).toBeDefined();

    const [noticePdfRes, badNoticeRes, traversalNoticeRes, kitabPdfRes, videoAsPdfRes, badLibRes] =
      await Promise.all([
        getNoticePdfRoute(
          new NextRequest(`http://localhost:3000/api/notices/${firstNotice.id}/pdf`),
          { params: Promise.resolve({ id: firstNotice.id }) }
        ),
        getNoticePdfRoute(
          new NextRequest("http://localhost:3000/api/notices/nonexistent123/pdf"),
          { params: Promise.resolve({ id: "nonexistent123" }) }
        ),
        getNoticePdfRoute(
          new NextRequest("http://localhost:3000/api/notices/bad/pdf"),
          { params: Promise.resolve({ id: "../../.env" }) }
        ),
        getLibraryPdfRoute(
          new NextRequest(`http://localhost:3000/api/library/${firstKitab.id}/pdf`),
          { params: Promise.resolve({ id: firstKitab.id }) }
        ),
        getLibraryPdfRoute(
          new NextRequest(`http://localhost:3000/api/library/${firstBayan.id}/pdf`),
          { params: Promise.resolve({ id: firstBayan.id }) }
        ),
        getLibraryPdfRoute(
          new NextRequest("http://localhost:3000/api/library/unknown999/pdf"),
          { params: Promise.resolve({ id: "unknown999" }) }
        ),
      ]);

    expect(noticePdfRes.status).toBe(200);
    expect(noticePdfRes.headers.get("Content-Type")).toBe("application/pdf");
    const noticeBytes = Buffer.from(await noticePdfRes.arrayBuffer()).toString("latin1");
    expect(noticeBytes.startsWith("%PDF-")).toBe(true);
    expect(noticeBytes).toContain("%%EOF");
    expect(noticeBytes).toContain(firstNotice.id);

    expect(badNoticeRes.status).toBe(404);
    expect(traversalNoticeRes.status).toBe(404);

    expect(kitabPdfRes.status).toBe(200);
    expect(kitabPdfRes.headers.get("Content-Type")).toBe("application/pdf");
    const kitabBytes = Buffer.from(await kitabPdfRes.arrayBuffer()).toString("latin1");
    expect(kitabBytes.startsWith("%PDF-")).toBe(true);
    expect(kitabBytes).toContain("%%EOF");
    expect(kitabBytes).toContain(firstKitab.id);

    expect(videoAsPdfRes.status).toBe(404);
    expect(badLibRes.status).toBe(404);
  }, 45_000);
});
