import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import prisma from "@/lib/prisma";
import { toBanglaDigits } from "@/lib/hijri";
import {
  clampPagination,
  countMultilingualWords,
  DARUL_IFTA_CATEGORIES,
  normalizeFatwaNumber,
  normalizeSearchQuery,
  normalizeTrackingCode,
  resolveCategory,
  resolveCategoryFilter,
  sanitizeBidiAndControlChars,
  stripArabicTashkeel,
  validateAskFatwaInput,
  validateFatwaNumber,
  validateMobilePhone,
  validateQuestionBodyWordLimit,
  validateTrackingCode,
} from "@/lib/validation/darul-ifta";
import {
  getTrackerStageMeta,
  isPubliclyVisible,
  type RawFatwaRecord,
  serializeForArchive,
  serializeForDetail,
  serializeForTracker,
  serializeForVerify,
} from "@/lib/darul-ifta/serializer";
import {
  getPublishedFatwaDetailByNumber,
  getPublishedFatwaVerifyByNumber,
} from "@/lib/darul-ifta/queries";
import { GET as searchFatwasRoute } from "@/app/api/darul-ifta/search/route";
import { POST as askFatwaRoute } from "@/app/api/darul-ifta/ask/route";
import { GET as trackFatwaRoute } from "@/app/api/darul-ifta/track/route";
import { GET as getFatwaPdfRoute } from "@/app/api/darul-ifta/[fatwaNumber]/pdf/route";

function repeatWords(word: string, count: number): string {
  return Array.from({ length: count }, () => word).join(" ");
}

function buildMixedProse(count: number): string {
  const pool = ["বাংলা", "مَسْأَلَةٌ", "Shariah", "যাকাত", "النِّكاح"];
  const tokens: string[] = [];
  for (let i = 0; i < count; i++) {
    const sep = i % 7 === 0 ? "\n\t  " : i % 5 === 0 ? " , " : " ";
    tokens.push(pool[i % pool.length] + sep);
  }
  return tokens.join("").trim();
}

describe("Phase 6 Exhaustive Real-World Combinatorial Matrix: Darul Ifta, pg_trgm, Maker-Checker & PDF Security", () => {
  const createdFatwaNumbers: string[] = [];
  const createdTrackingCodes: string[] = [];
  const testPhones = new Set<string>();
  const uniqueSuffix = String(Date.now()).slice(-5);

  const pubFatwa1 = `TEST-1448-6${uniqueSuffix.slice(0, 3)}`;
  const pubFatwa2 = `TEST-1448-7${uniqueSuffix.slice(0, 3)}`;
  const draftFatwa = `TEST-DRF-6${uniqueSuffix.slice(0, 3)}`;
  const incomingFatwa = `TEST-INC-6${uniqueSuffix.slice(0, 3)}`;
  const revFatwa = `TEST-REV-6${uniqueSuffix.slice(0, 3)}`;

  const pubTrack1 = `TEST-IF-${uniqueSuffix}-1`;
  const pubTrack2 = `TEST-IF-${uniqueSuffix}-2`;
  const draftTrack = `TEST-IF-${uniqueSuffix}-3`;
  const incomingTrack = `TEST-IF-${uniqueSuffix}-4`;
  const revTrack = `TEST-IF-${uniqueSuffix}-5`;

  const secretPhone = "+8801799665544";

  beforeAll(async () => {
    testPhones.add(secretPhone);

    const rows = [
      {
        fatwaNumber: pubFatwa1,
        trackingCode: pubTrack1,
        category: "মুয়ামালাত ও ব্যবসা",
        askerName: "TEST-Asker Pub1",
        askerPhone: secretPhone,
        questionTitleBn: "TEST-মৌসুমি মুদারাবা ব্যবসার লভ্যাংশ বণ্টন",
        questionBodyBn: "মুদারাবা ব্যবসায় মূলধনদাতা ও শ্রমদাতার মধ্যে লভ্যাংশ বণ্টনের শরয়ী নীতিমালা কী?",
        answerBodyBn: "মুদারাবা অংশীদারিত্বে চুক্তির শুরুতেই আনুপাতিক শতকরা হারে লভ্যাংশ নির্ধারণ করতে হয়।",
        arabicHawalaRtl:
          "الْمُضَارَبَةُ عَقْدٌ عَلَى الشَّرِكَةِ فِي الرِّبْحِ بِمَالٍ مِنْ جَانِبٍ وَعَمَلٍ مِنْ جَانِبٍ آخَرَ. (الهداية: ٣/٢٠٥)",
        status: "PUBLISHED_WITH_SEAL" as const,
        hijriDateLabel: "২৫ জুমাদাল উখরা ১৪৪৮ হিজরি",
        publishedAt: new Date("2026-12-18T12:00:00.000Z"),
      },
      {
        fatwaNumber: pubFatwa2,
        trackingCode: pubTrack2,
        category: "যাকাত ও ফিতরা",
        askerName: "TEST-Asker Pub2",
        askerPhone: secretPhone,
        questionTitleBn: "TEST-প্রবাসী আয়ের সঞ্চয়ে যাকাত নির্ধারণ",
        questionBodyBn: "বিদেশে অর্জিত সঞ্চিত অর্থের ওপর যাকাত ফরজ হওয়ার শর্ত কী?",
        answerBodyBn: "নিসাব পরিমাণ সঞ্চিত অর্থ এক চান্দ্রবছর অতিবাহিত হলে ২.৫% যাকাত আদায় ফরজ।",
        arabicHawalaRtl: "تَجِبُ الزَّكَاةُ فِي النَّقْدَيْنِ إِذَا بَلَغَا نِصَابًا. (رد المحتار: ٢/٢٩٥)",
        status: "PUBLISHED_WITH_SEAL" as const,
        hijriDateLabel: "২৪ জুমাদাল উখরা ১৪৪৮ হিজরি",
        publishedAt: new Date("2026-12-17T12:00:00.000Z"),
      },
      {
        fatwaNumber: draftFatwa,
        trackingCode: draftTrack,
        category: "মুয়ামালাত ও ব্যবসা",
        askerName: "TEST-Asker Draft",
        askerPhone: secretPhone,
        questionTitleBn: "TEST-অপ্রকাশিত খসড়া ফতোয়া মুদারাবা লিক-চেক",
        questionBodyBn: "খসড়া প্রশ্ন মুদারাবা বিষয়ক।",
        answerBodyBn: "PRIVATE_DRAFT_MUST_NEVER_BE_PUBLIC মুদারাবা",
        arabicHawalaRtl: "الْمُضَارَبَةُ PRIVATE_DRAFT_ARABIC",
        status: "DRAFTED_BY_MUFTI_SANI" as const,
        hijriDateLabel: "২৫ জুমাদাল উখরা ১৪৪৮ হিজরি",
        publishedAt: null,
      },
      {
        fatwaNumber: incomingFatwa,
        trackingCode: incomingTrack,
        category: "নামাজ ও ইবাদত",
        askerName: null,
        askerPhone: secretPhone,
        questionTitleBn: "TEST-গৃহীত প্রশ্ন মুদারাবা নন-লিক",
        questionBodyBn: "অপেক্ষমান প্রশ্ন।",
        answerBodyBn: "PRIVATE_INCOMING_SHOULD_NOT_SHOW",
        arabicHawalaRtl: null,
        status: "INCOMING_QUESTION" as const,
        hijriDateLabel: "২৫ জুমাদাল উখরা ১৪৪৮ হিজরি",
        publishedAt: null,
      },
      {
        fatwaNumber: revFatwa,
        trackingCode: revTrack,
        category: "পারিবারিক আইন",
        askerName: "TEST-Asker Revision",
        askerPhone: secretPhone,
        questionTitleBn: "TEST-সংশোধনাধীন ফতোয়া মুদারাবা নন-লিক",
        questionBodyBn: "সংশোধন প্রশ্ন।",
        answerBodyBn: "PRIVATE_REVISION_SHOULD_NOT_SHOW",
        arabicHawalaRtl: null,
        status: "REVISION_REQUESTED" as const,
        hijriDateLabel: "২৫ জুমাদাল উখরা ১৪৪৮ হিজরি",
        publishedAt: null,
      },
    ];

    for (const r of rows) {
      createdFatwaNumbers.push(r.fatwaNumber);
      createdTrackingCodes.push(r.trackingCode);
    }

    await prisma.fatwa.createMany({ data: rows });
  }, 60_000);

  afterAll(async () => {
    try {
      await Promise.all([
        prisma.fatwa.deleteMany({
          where: {
            OR: [
              { fatwaNumber: { in: createdFatwaNumbers } },
              { trackingCode: { in: createdTrackingCodes } },
              { fatwaNumber: { startsWith: "TEST-" } },
              { trackingCode: { startsWith: "TEST-" } },
            ],
          },
        }),
        prisma.smsLog.deleteMany({
          where: {
            OR: [
              { phone: { in: Array.from(testPhones) } },
              { message: { contains: "TEST-" } },
            ],
          },
        }),
      ]);
    } finally {
      await prisma.$disconnect();
    }
  }, 60_000);

  // --------------------------------------------------------------------------
  // Suite 6A: Validation, Multilingual Word Counter & Format Combination Matrix
  // --------------------------------------------------------------------------
  it("Suite 6A: verifies word counts across 4 scripts x 7 bounds, BD carriers x 4 formats, category aliases & pagination", () => {
    // 1. Word Counter × Script Matrix (7 × 4 = 28 exact combinations)
    const boundaryCounts = [0, 1, 2, 499, 500, 501, 650];
    const builders = [
      (n: number) => repeatWords("মাসআলা", n),
      (n: number) => repeatWords("الصَّلَاةُ", n),
      (n: number) => repeatWords("Shariah", n),
      (n: number) => buildMixedProse(n),
    ];

    for (const builder of builders) {
      for (const expectedCount of boundaryCounts) {
        const text = expectedCount === 0 ? "   \n\t — । " : builder(expectedCount);
        expect(countMultilingualWords(text)).toBe(expectedCount);
        const check = validateQuestionBodyWordLimit(text);
        expect(check.wordCount).toBe(expectedCount);
        if (expectedCount >= 1 && expectedCount <= 500) {
          expect(check.valid).toBe(true);
        } else {
          expect(check.valid).toBe(false);
        }
      }
    }

    // 2. BD Mobile Carrier × Format Matrix (7 prefixes × 4 formats = 28 valid + invalid matrix)
    const validPrefixes = ["013", "014", "015", "016", "017", "018", "019"];
    for (const prefix of validPrefixes) {
      const formats = [
        `${prefix}12345678`,
        `88${prefix}12345678`,
        `+88${prefix}12345678`,
        `+880 ${prefix.slice(1)}12-345678`,
      ];
      for (const rawPhone of formats) {
        const check = validateMobilePhone(rawPhone);
        expect(check.valid).toBe(true);
        expect(check.normalized).toBe(`+88${prefix}12345678`);
      }
    }

    const invalidPhones = [
      "01012345678",
      "01112345678",
      "01212345678",
      "0171234567",
      "017123456789",
      "abcdefghijk",
      "",
      "   ",
    ];
    for (const badPhone of invalidPhones) {
      expect(validateMobilePhone(badPhone).valid).toBe(false);
    }

    // 3. Category × Alias Matrix
    for (const cat of DARUL_IFTA_CATEGORIES) {
      expect(resolveCategory(cat.nameBn)?.key).toBe(cat.key);
      expect(resolveCategory(cat.nameEn)?.key).toBe(cat.key);
      expect(resolveCategory(cat.key)?.key).toBe(cat.key);
      for (const alias of cat.aliases) {
        expect(resolveCategory(alias)?.nameBn).toBe(cat.nameBn);
        expect(resolveCategoryFilter(alias).categoryBn).toBe(cat.nameBn);
      }
    }
    expect(resolveCategoryFilter("ALL")).toEqual({ valid: true, categoryBn: undefined });
    expect(resolveCategoryFilter("সকল")).toEqual({ valid: true, categoryBn: undefined });
    expect(resolveCategoryFilter("")).toEqual({ valid: true, categoryBn: undefined });
    expect(resolveCategoryFilter("invalid-category-xyz").valid).toBe(false);

    // 4. Tracking Code & Fatwa Number Normalization Matrix
    expect(normalizeTrackingCode("  if-১৪৪৮-০৩২  ")).toBe("IF-1448-032");
    expect(normalizeTrackingCode("আইএফ-১৪৪৮-০০১")).toBe("IF-1448-001");
    expect(validateTrackingCode("  if-১৪৪৮-০০৩২ ").normalized).toBe("IF-1448-0032");
    expect(validateTrackingCode("INVALID_CODE").valid).toBe(false);

    expect(normalizeFatwaNumber("  ১৪৪৮-০৩২ ")).toBe("1448-032");
    expect(validateFatwaNumber("ftw-১৪৪৮-০১০১").normalized).toBe("FTW-1448-0101");
    expect(validateFatwaNumber("../etc/passwd").valid).toBe(false);

    // 5. Pagination & Limit Clamping Matrix (6 × 7 = 42 combinations)
    const pages = [-5, 0, 1, 2, 1000, Number.NaN];
    const limits = [-1, 0, 1, 10, 50, 500, Number.NaN];
    for (const p of pages) {
      for (const l of limits) {
        const res = clampPagination(p, l);
        expect(res.page).toBeGreaterThanOrEqual(1);
        expect(res.page).toBeLessThanOrEqual(1000);
        expect(res.limit).toBeGreaterThanOrEqual(1);
        expect(res.limit).toBeLessThanOrEqual(50);
        expect(res.offset).toBe((res.page - 1) * res.limit);
      }
    }
  });

  // --------------------------------------------------------------------------
  // Suite 6B: Complete Maker-Checker State × Public Surface Matrix (4 × 5 = 20)
  // --------------------------------------------------------------------------
  it("Suite 6B: enforces exact 4x5 Maker-Checker state visibility & 4-stage tracker mapping", () => {
    const allStatuses = [
      "INCOMING_QUESTION",
      "DRAFTED_BY_MUFTI_SANI",
      "REVISION_REQUESTED",
      "PUBLISHED_WITH_SEAL",
    ] as const;

    const surfaces = ["archive", "search", "detail", "verify", "pdf"] as const;

    const baseRecord: RawFatwaRecord = {
      fatwaNumber: "1448-999",
      trackingCode: "IF-1448-9999",
      category: "যাকাত ও ফিতরা",
      askerPhone: "+8801711223344",
      questionTitleBn: "নমুনা প্রশ্ন",
      questionBodyBn: "নমুনা বিস্তারিত",
      answerBodyBn: "নমুনা উত্তর",
      arabicHawalaRtl: "النص العربي",
      status: "INCOMING_QUESTION",
      hijriDateLabel: "২৫ জুমাদাল উখরা ১৪৪৮ হিজরি",
      publishedAt: new Date(),
    };

    for (const status of allStatuses) {
      const visible = isPubliclyVisible(status);
      expect(visible).toBe(status === "PUBLISHED_WITH_SEAL");

      const rec: RawFatwaRecord = { ...baseRecord, status };
      for (const surface of surfaces) {
        if (surface === "archive" || surface === "search") {
          const item = serializeForArchive(rec);
          expect(item !== null).toBe(status === "PUBLISHED_WITH_SEAL");
        } else if (surface === "detail" || surface === "pdf") {
          const detail = serializeForDetail(rec);
          expect(detail !== null).toBe(status === "PUBLISHED_WITH_SEAL");
        } else {
          const verify = serializeForVerify(rec);
          expect(verify !== null).toBe(status === "PUBLISHED_WITH_SEAL");
        }
      }

      const stageMeta = getTrackerStageMeta(status);
      const tracked = serializeForTracker(rec);
      expect(tracked.stage).toBe(stageMeta.stage);
      expect(tracked.stageLabelBn.length).toBeGreaterThan(3);
      expect(tracked.stageLabelEn.length).toBeGreaterThan(5);
      if (status === "PUBLISHED_WITH_SEAL") {
        expect(tracked.stage).toBe(4);
        expect(tracked.publicUrl).toBe("/darul-ifta/1448-999");
      } else {
        expect(tracked.stage).toBeLessThan(4);
        expect(tracked.publicUrl).toBeNull();
      }
    }
  });

  // --------------------------------------------------------------------------
  // Suite 6C: Arabic RTL Integrity & Security Injection Defense Matrix
  // --------------------------------------------------------------------------
  it("Suite 6C: preserves Arabic Tashkeel/Quranic brackets, neutralizes Bidi spoofing & rejects attacks", () => {
    const classicalArabic =
      "وَآتُوا النِّسَاءَ صَدُقَاتِهِنَّ نِحْلَةً ﴿النساء: ٤﴾؛ (رد المحتار: ٣/١٠١؛ الهداية: ٢/٣١٥)";
    expect(sanitizeBidiAndControlChars(classicalArabic)).toBe(classicalArabic);
    const cleanAr = stripArabicTashkeel(classicalArabic);
    expect(cleanAr).toContain("النساء");
    expect(cleanAr).toContain("﴿النساء: ٤﴾");

    // Bidi spoofing neutralization (RLO \u202E, LRO \u202D, isolates \u2066-\u2069)
    const spoofed = "মাসআলা \u202Eexe.pdf\u202C \u2066النكاح\u2069";
    const neutralized = sanitizeBidiAndControlChars(spoofed);
    expect(neutralized).not.toMatch(/[\u202A-\u202E\u2066-\u2069]/);
    expect(neutralized).toContain("মাসআলা");
    expect(neutralized).toContain("النكاح");

    // Attack vector matrix across Ask, Track & Search validators
    const attackPayloads = [
      "' OR '1'='1",
      '"; DROP TABLE "Fatwa";--',
      'UNION SELECT passwordHash FROM "User"',
      "<script>alert(1)</script>",
      "<img src=x onerror=alert(1)>",
      "../../.env",
      "abc\x00def",
      "অ".repeat(15000),
    ];

    for (const payload of attackPayloads) {
      const askAttempt = validateAskFatwaInput({
        category: "যাকাত ও ফিতরা",
        askerName: payload,
        askerPhone: "01712345678",
        questionTitleBn: payload,
        questionBodyBn: payload,
      });
      expect(askAttempt.valid).toBe(false);

      expect(validateTrackingCode(payload).valid).toBe(false);
      expect(validateFatwaNumber(payload).valid).toBe(false);

      const searchNorm = normalizeSearchQuery(payload);
      expect(searchNorm.query.length).toBeLessThanOrEqual(160);
      expect(searchNorm.query).not.toMatch(/[<>]/);
      expect(searchNorm.query).not.toContain("\x00");
    }
  });

  // --------------------------------------------------------------------------
  // Suite 6D: Zero-PII & Draft Non-Leakage Serializer Matrix (4 × 4 × 2 = 32)
  // --------------------------------------------------------------------------
  it("Suite 6D: guarantees zero PII & zero unpublished draft leakage across 32 serializer combinations", () => {
    const statuses = [
      "INCOMING_QUESTION",
      "DRAFTED_BY_MUFTI_SANI",
      "REVISION_REQUESTED",
      "PUBLISHED_WITH_SEAL",
    ] as const;
    const askerModes = [null, "জনাব গোপন প্রশ্নকারী"] as const;

    const sensitivePhone = "+8801799887766";
    const sensitiveMakerEmail = "mufti.sani@jamiamadrasa.edu.bd";
    const sensitiveCheckerEmail = "chief.mufti@jamiamadrasa.edu.bd";
    const sensitiveMakerHash = "$2b$SecretMakerPasswordHash";
    const sensitiveCheckerHash = "$2b$SecretCheckerPasswordHash";
    const draftAnswer = "SECRET_DRAFT_ANSWER_TOKEN_XYZ";
    const draftHawala = "SECRET_DRAFT_HAWALA_TOKEN_XYZ";

    for (const status of statuses) {
      for (const askerName of askerModes) {
        const record: RawFatwaRecord = {
          id: "internal-id-secret",
          fatwaNumber: "1448-888",
          trackingCode: "IF-1448-8888",
          category: "পারিবারিক আইন",
          askerName,
          askerPhone: sensitivePhone,
          questionTitleBn: "নমুনা শিরোনাম",
          questionBodyBn: "নমুনা বিস্তারিত",
          answerBodyBn: draftAnswer,
          arabicHawalaRtl: draftHawala,
          status,
          hijriDateLabel: "২৫ জুমাদাল উখরা ১৪৪৮ হিজরি",
          publishedAt: status === "PUBLISHED_WITH_SEAL" ? new Date() : null,
          maker: {
            name: "মুফতি সানী",
            email: sensitiveMakerEmail,
            passwordHash: sensitiveMakerHash,
          },
          checker: {
            name: "প্রধান মুফতি",
            email: sensitiveCheckerEmail,
            passwordHash: sensitiveCheckerHash,
          },
        };

        const outputs = [
          serializeForArchive(record),
          serializeForDetail(record),
          serializeForVerify(record),
          serializeForTracker(record),
        ];

        for (const dto of outputs) {
          const serialized = JSON.stringify(dto);
          expect(serialized).not.toContain(sensitivePhone);
          expect(serialized).not.toContain("887766");
          expect(serialized).not.toContain(sensitiveMakerEmail);
          expect(serialized).not.toContain(sensitiveCheckerEmail);
          expect(serialized).not.toContain(sensitiveMakerHash);
          expect(serialized).not.toContain(sensitiveCheckerHash);
          expect(serialized).not.toContain("internal-id-secret");

          if (status !== "PUBLISHED_WITH_SEAL") {
            expect(serialized).not.toContain(draftAnswer);
            expect(serialized).not.toContain(draftHawala);
          }
        }
      }
    }
  });

  // --------------------------------------------------------------------------
  // Suite 6E: Live Neon pg_trgm Multilingual Search & Ranking Integration
  // --------------------------------------------------------------------------
  it(
    "Suite 6E: executes live Neon pg_trgm search across Bangla, typos, Arabic, Fatwa No, category, pagination & SQLi",
    async () => {
      const mustExcludeUnpublished = (items: Array<{ fatwaNumber: string }>) => {
        const nums = items.map((i) => i.fatwaNumber);
        expect(nums).not.toContain(draftFatwa);
        expect(nums).not.toContain(incomingFatwa);
        expect(nums).not.toContain(revFatwa);
      };

      // Run independent search checks concurrently in parallel batches for snappy Neon execution
      const [
        emptyAllRes,
        exactBnRes,
        typoBnRes,
        arabicCleanRes,
        englishTranslitRes,
        fatwaNoRes,
        catMatchRes,
        catMismatchRes,
        page1Res,
        page2Res,
        page99Res,
        sqliRes,
      ] = await Promise.all([
        searchFatwasRoute(
          new NextRequest("http://localhost:3000/api/darul-ifta/search?category=ALL")
        ),
        searchFatwasRoute(
          new NextRequest(
            `http://localhost:3000/api/darul-ifta/search?q=${encodeURIComponent("মুদারাবা")}`
          )
        ),
        searchFatwasRoute(
          new NextRequest(
            `http://localhost:3000/api/darul-ifta/search?q=${encodeURIComponent("মুদারবা")}`
          )
        ),
        searchFatwasRoute(
          new NextRequest(
            `http://localhost:3000/api/darul-ifta/search?q=${encodeURIComponent("المضاربة")}`
          )
        ),
        searchFatwasRoute(
          new NextRequest(
            `http://localhost:3000/api/darul-ifta/search?q=${encodeURIComponent("salam")}`
          )
        ),
        searchFatwasRoute(
          new NextRequest(
            `http://localhost:3000/api/darul-ifta/search?q=${encodeURIComponent(pubFatwa1)}`
          )
        ),
        searchFatwasRoute(
          new NextRequest(
            `http://localhost:3000/api/darul-ifta/search?q=${encodeURIComponent("মুদারাবা")}&category=${encodeURIComponent("মুয়ামালাত ও ব্যবসা")}`
          )
        ),
        searchFatwasRoute(
          new NextRequest(
            `http://localhost:3000/api/darul-ifta/search?q=${encodeURIComponent("মুদারাবা")}&category=${encodeURIComponent("পবিত্রতা ও তাহারাত")}`
          )
        ),
        searchFatwasRoute(
          new NextRequest("http://localhost:3000/api/darul-ifta/search?page=1&limit=2")
        ),
        searchFatwasRoute(
          new NextRequest("http://localhost:3000/api/darul-ifta/search?page=2&limit=2")
        ),
        searchFatwasRoute(
          new NextRequest("http://localhost:3000/api/darul-ifta/search?page=99&limit=2")
        ),
        searchFatwasRoute(
          new NextRequest(
            `http://localhost:3000/api/darul-ifta/search?q=${encodeURIComponent("' OR 1=1--")}`
          )
        ),
      ]);

      // 1. Empty browse + unpublished check
      expect(emptyAllRes.status).toBe(200);
      const emptyAllJson = await emptyAllRes.json();
      expect(emptyAllJson.items.length).toBeGreaterThanOrEqual(5);
      mustExcludeUnpublished(emptyAllJson.items);

      // 2. Exact Bangla keyword match
      expect(exactBnRes.status).toBe(200);
      const exactBnJson = await exactBnRes.json();
      expect(exactBnJson.items.some((i: { fatwaNumber: string }) => i.fatwaNumber === pubFatwa1)).toBe(
        true
      );
      mustExcludeUnpublished(exactBnJson.items);

      // 3. Typo-tolerant pg_trgm Bangla match ("মুদারবা" -> "মুদারাবা")
      expect(typoBnRes.status).toBe(200);
      const typoBnJson = await typoBnRes.json();
      expect(typoBnJson.items.some((i: { fatwaNumber: string }) => i.fatwaNumber === pubFatwa1)).toBe(
        true
      );
      mustExcludeUnpublished(typoBnJson.items);

      // 4. Classical Arabic Tashkeel-insensitive match ("المضاربة" -> "الْمُضَارَبَةُ")
      expect(arabicCleanRes.status).toBe(200);
      const arabicJson = await arabicCleanRes.json();
      expect(arabicJson.items.some((i: { fatwaNumber: string }) => i.fatwaNumber === pubFatwa1)).toBe(
        true
      );
      mustExcludeUnpublished(arabicJson.items);

      // 5. English transliteration ("salam" -> "1448-032")
      expect(englishTranslitRes.status).toBe(200);
      const englishJson = await englishTranslitRes.json();
      expect(englishJson.items.length).toBeGreaterThanOrEqual(1);
      mustExcludeUnpublished(englishJson.items);

      // 6. Fatwa Number search
      expect(fatwaNoRes.status).toBe(200);
      const fatwaNoJson = await fatwaNoRes.json();
      expect(fatwaNoJson.items[0]?.fatwaNumber).toBe(pubFatwa1);

      // 7. Category match vs mismatch
      const catMatchJson = await catMatchRes.json();
      expect(catMatchJson.items.some((i: { fatwaNumber: string }) => i.fatwaNumber === pubFatwa1)).toBe(
        true
      );
      const catMismatchJson = await catMismatchRes.json();
      expect(
        catMismatchJson.items.some((i: { fatwaNumber: string }) => i.fatwaNumber === pubFatwa1)
      ).toBe(false);

      // 8. Pagination slice checks
      const p1 = await page1Res.json();
      const p2 = await page2Res.json();
      const p99 = await page99Res.json();
      expect(p1.page).toBe(1);
      expect(p1.items.length).toBe(2);
      expect(p2.page).toBe(2);
      expect(p2.items.length).toBeGreaterThanOrEqual(1);
      expect(p1.items[0]?.fatwaNumber).not.toBe(p2.items[0]?.fatwaNumber);
      expect(p99.items.length).toBe(0);
      expect(p99.totalCount).toBe(p1.totalCount);

      // 9. Parameterized SQLi resilience
      expect(sqliRes.status).toBe(200);
      const sqliJson = await sqliRes.json();
      mustExcludeUnpublished(sqliJson.items);
    },
    90_000
  );

  // --------------------------------------------------------------------------
  // Suite 6F: Live Ask-a-Question, Tracking, Public Verification & PDF Lifecycle
  // --------------------------------------------------------------------------
  it(
    "Suite 6F: executes Ask POST + SmsLog, 4-status Track GET, Detail/Verify loaders & PDF binary lifecycle",
    async () => {
      const askPhone = "+8801788112233";
      testPhones.add(askPhone);

      // 1. Valid Named + Anonymous Ask submissions in parallel + Invalid 400 batch
      const validNamedReq = new NextRequest("http://localhost:3000/api/darul-ifta/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: "নামাজ ও ইবাদত",
          askerName: "TEST-মুহাম্মাদ ফয়সাল",
          askerPhone: askPhone,
          questionTitleBn: "TEST-নফল নামাজের কিরাত সংক্রান্ত মাসআলা",
          questionBodyBn: "নফল নামাজে প্রথম রাকাতে ছোট সূরা ও দ্বিতীয় রাকাতে বড় সূরা পড়া যাবে কি?",
        }),
      });

      const validAnonReq = new NextRequest("http://localhost:3000/api/darul-ifta/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: "PRAYER",
          askerName: "",
          askerPhone: "01888112233",
          questionTitleBn: "TEST-গোপন প্রশ্নকারীর মাসআলা",
          questionBodyBn: "অজু অবস্থায় ঘুমিয়ে গেলে হুকুম কী?",
        }),
      });
      testPhones.add("+8801888112233");

      const invalidPayloads = [
        {
          category: "নামাজ ও ইবাদত",
          askerPhone: askPhone,
          questionTitleBn: "TEST-শিরোনাম",
          questionBodyBn: repeatWords("শব্দ", 501),
        },
        {
          category: "নামাজ ও ইবাদত",
          askerPhone: askPhone,
          questionTitleBn: "TEST-শিরোনাম",
          questionBodyBn: "   ",
        },
        {
          category: "নামাজ ও ইবাদত",
          askerPhone: askPhone,
          questionTitleBn: "",
          questionBodyBn: "প্রশ্ন",
        },
        {
          category: "নামাজ ও ইবাদত",
          askerPhone: "01112345678",
          questionTitleBn: "TEST-শিরোনাম",
          questionBodyBn: "বিস্তারিত প্রশ্ন",
        },
        {
          category: "UnknownCategory",
          askerPhone: askPhone,
          questionTitleBn: "TEST-শিরোনাম",
          questionBodyBn: "বিস্তারিত প্রশ্ন",
        },
      ];

      const [namedRes, anonRes, ...invalidAskResponses] = await Promise.all([
        askFatwaRoute(validNamedReq),
        askFatwaRoute(validAnonReq),
        ...invalidPayloads.map((payload) =>
          askFatwaRoute(
            new NextRequest("http://localhost:3000/api/darul-ifta/ask", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            })
          )
        ),
      ]);

      expect(namedRes.status).toBe(201);
      const namedJson = await namedRes.json();
      expect(namedJson.ok).toBe(true);
      expect(namedJson.trackingCode).toMatch(/^TEST-IF-1448-\d{4}$/);
      expect(namedJson.stage).toBe(1);
      createdTrackingCodes.push(namedJson.trackingCode);

      expect(anonRes.status).toBe(201);
      const anonJson = await anonRes.json();
      expect(anonJson.ok).toBe(true);
      createdTrackingCodes.push(anonJson.trackingCode);

      for (const badRes of invalidAskResponses) {
        expect(badRes.status).toBe(400);
      }

      // Confirm 1+ SmsLog inserted for valid asker phone and INCOMING_QUESTION persisted
      const [savedFatwa, smsCount] = await Promise.all([
        prisma.fatwa.findUnique({ where: { trackingCode: namedJson.trackingCode } }),
        prisma.smsLog.count({
          where: { phone: askPhone, category: "FATWA_TRACKING" },
        }),
      ]);
      expect(savedFatwa?.status).toBe("INCOMING_QUESTION");
      expect(smsCount).toBeGreaterThanOrEqual(1);

      // 2. Track ALL 4 statuses + Bangla digits/lowercase normalization + unknown/malformed
      const trackCodeBn = pubTrack1
        .toLowerCase()
        .replace(/\d/g, (d) => toBanglaDigits(Number(d)));

      const [t1, t2, t3, t4, tNorm, tMissing, tBad] = await Promise.all([
        trackFatwaRoute(
          new NextRequest(
            `http://localhost:3000/api/darul-ifta/track?code=${encodeURIComponent(incomingTrack)}`
          )
        ),
        trackFatwaRoute(
          new NextRequest(
            `http://localhost:3000/api/darul-ifta/track?code=${encodeURIComponent(draftTrack)}`
          )
        ),
        trackFatwaRoute(
          new NextRequest(
            `http://localhost:3000/api/darul-ifta/track?code=${encodeURIComponent(revTrack)}`
          )
        ),
        trackFatwaRoute(
          new NextRequest(
            `http://localhost:3000/api/darul-ifta/track?code=${encodeURIComponent(pubTrack1)}`
          )
        ),
        trackFatwaRoute(
          new NextRequest(
            `http://localhost:3000/api/darul-ifta/track?code=${encodeURIComponent(`  ${trackCodeBn}  `)}`
          )
        ),
        trackFatwaRoute(
          new NextRequest(
            "http://localhost:3000/api/darul-ifta/track?code=IF-1448-999999"
          )
        ),
        trackFatwaRoute(
          new NextRequest(
            `http://localhost:3000/api/darul-ifta/track?code=${encodeURIComponent("bad';--")}`
          )
        ),
      ]);

      const d1 = await t1.json();
      const d2 = await t2.json();
      const d3 = await t3.json();
      const d4 = await t4.json();
      const dNorm = await tNorm.json();

      expect(t1.status).toBe(200);
      expect(d1.stage).toBe(1);
      expect(d1.publicUrl).toBeNull();
      expect(JSON.stringify(d1)).not.toContain(secretPhone);
      expect(JSON.stringify(d1)).not.toContain("PRIVATE_");

      expect(t2.status).toBe(200);
      expect(d2.stage).toBe(2);
      expect(d2.publicUrl).toBeNull();
      expect(JSON.stringify(d2)).not.toContain("PRIVATE_");

      expect(t3.status).toBe(200);
      expect(d3.stage).toBe(3);
      expect(d3.publicUrl).toBeNull();
      expect(JSON.stringify(d3)).not.toContain("PRIVATE_");

      expect(t4.status).toBe(200);
      expect(d4.stage).toBe(4);
      expect(d4.publicUrl).toBe(`/darul-ifta/${pubFatwa1}`);

      expect(tNorm.status).toBe(200);
      expect(dNorm.trackingCode).toBe(pubTrack1);

      expect(tMissing.status).toBe(404);
      expect(tBad.status).toBe(400);

      // 3. PDF Binary & Maker-Checker Enforcement + 4. Detail & QR Verification Loaders
      const [
        pdfPubRes,
        pdfDraftRes,
        pdfIncRes,
        pdfRevRes,
        pdfUnknownRes,
        detailPub,
        detailDraft,
        detailInc,
        detailRev,
        detailMissing,
        verifyPub,
        verifyDraft,
        verifyInc,
        verifyRev,
      ] = await Promise.all([
        getFatwaPdfRoute(
          new NextRequest(`http://localhost:3000/api/darul-ifta/${pubFatwa1}/pdf`),
          { params: Promise.resolve({ fatwaNumber: pubFatwa1 }) }
        ),
        getFatwaPdfRoute(
          new NextRequest(`http://localhost:3000/api/darul-ifta/${draftFatwa}/pdf`),
          { params: Promise.resolve({ fatwaNumber: draftFatwa }) }
        ),
        getFatwaPdfRoute(
          new NextRequest(`http://localhost:3000/api/darul-ifta/${incomingFatwa}/pdf`),
          { params: Promise.resolve({ fatwaNumber: incomingFatwa }) }
        ),
        getFatwaPdfRoute(
          new NextRequest(`http://localhost:3000/api/darul-ifta/${revFatwa}/pdf`),
          { params: Promise.resolve({ fatwaNumber: revFatwa }) }
        ),
        getFatwaPdfRoute(
          new NextRequest("http://localhost:3000/api/darul-ifta/1448-999999/pdf"),
          { params: Promise.resolve({ fatwaNumber: "1448-999999" }) }
        ),
        getPublishedFatwaDetailByNumber(pubFatwa1),
        getPublishedFatwaDetailByNumber(draftFatwa),
        getPublishedFatwaDetailByNumber(incomingFatwa),
        getPublishedFatwaDetailByNumber(revFatwa),
        getPublishedFatwaDetailByNumber("1448-999999"),
        getPublishedFatwaVerifyByNumber(pubFatwa1),
        getPublishedFatwaVerifyByNumber(draftFatwa),
        getPublishedFatwaVerifyByNumber(incomingFatwa),
        getPublishedFatwaVerifyByNumber(revFatwa),
      ]);

      expect(pdfPubRes.status).toBe(200);
      expect(pdfPubRes.headers.get("Content-Type")).toBe("application/pdf");
      const pdfText = Buffer.from(await pdfPubRes.arrayBuffer()).toString("latin1");
      expect(pdfText.startsWith("%PDF-")).toBe(true);
      expect(pdfText).toContain("%%EOF");
      expect(pdfText).toContain(pubFatwa1);
      expect(pdfText).not.toContain(secretPhone);

      expect(pdfDraftRes.status).toBe(404);
      expect(pdfIncRes.status).toBe(404);
      expect(pdfRevRes.status).toBe(404);
      expect(pdfUnknownRes.status).toBe(404);

      expect(detailPub).not.toBeNull();
      expect(detailPub?.fatwaNumber).toBe(pubFatwa1);
      expect(JSON.stringify(detailPub)).not.toContain(secretPhone);
      expect(detailDraft).toBeNull();
      expect(detailInc).toBeNull();
      expect(detailRev).toBeNull();
      expect(detailMissing).toBeNull();

      expect(verifyPub).not.toBeNull();
      expect(verifyPub?.verified).toBe(true);
      expect(JSON.stringify(verifyPub)).not.toContain(secretPhone);
      expect(verifyDraft).toBeNull();
      expect(verifyInc).toBeNull();
      expect(verifyRev).toBeNull();
    },
    90_000
  );
});
