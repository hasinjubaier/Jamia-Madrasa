import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import { ACADEMIC_DEPARTMENTS } from "@/lib/data/academic-content";
import {
  serializeForArchive,
  type SerializedFatwaArchiveItem,
} from "@/lib/darul-ifta/serializer";

export interface CachedDepartmentItem {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  durationLabel: string;
  descriptionBn: string;
  syllabusPdfUrl: string | null;
  displayOrder: number;
}

export interface CachedNoticeItem {
  id: string;
  titleBn: string;
  isPinned: boolean;
}

export interface CachedDonationSummary {
  verifiedCount: number;
  totalVerifiedBdt: number;
  byFund: Array<{
    fundType: string;
    count: number;
    totalBdt: number;
  }>;
}

export interface CachedResultsMeta {
  departments: Array<{
    slug: string;
    nameBn: string;
    nameEn: string;
  }>;
  terms: string[];
  sampleRolls: Array<{
    roll: string;
    labelBn: string;
    departmentSlug: string;
  }>;
}

export interface CachedDarulIftaArchive {
  items: SerializedFatwaArchiveItem[];
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
  query: string;
  category: string | null;
}

const FALLBACK_DEPARTMENTS: CachedDepartmentItem[] = ACADEMIC_DEPARTMENTS.map(
  (dept, idx) => ({
    id: dept.canonicalSlug,
    slug: dept.canonicalSlug,
    nameBn: dept.titleBn,
    nameEn: dept.titleEn,
    durationLabel: dept.durationLabel,
    descriptionBn: dept.descriptionBn,
    syllabusPdfUrl: `/api/departments/${dept.canonicalSlug}/syllabus`,
    displayOrder: idx + 1,
  })
);

const FALLBACK_NOTICES: CachedNoticeItem[] = [
  {
    id: "fallback-notice-1",
    titleBn: "১৪৪৮ হিজরি নতুন শিক্ষাবর্ষে ভর্তি বিজ্ঞপ্তি ও নিয়মাবলী",
    isPinned: true,
  },
  {
    id: "fallback-notice-2",
    titleBn: "প্রথম সাময়িক পরীক্ষার সময়সূচি ও আসন বিন্যাস",
    isPinned: false,
  },
  {
    id: "fallback-notice-3",
    titleBn: "লিল্লাহ বোর্ডিং ও যাকাত তহবিল সহায়তা আবেদন",
    isPinned: false,
  },
];

const FALLBACK_TERMS = [
  "১ম সাময়িক পরীক্ষা — ১৪৪৮ হিজরি",
  "বার্ষিক পরীক্ষা — ১৪৪৭ হিজরি",
];

const FALLBACK_SAMPLE_ROLLS: CachedResultsMeta["sampleRolls"] = [
  { roll: "JM-HIFZ-101", labelBn: "হিফজ (লাইভ)", departmentSlug: "hifzul-quran" },
  { roll: "JM-1448-H001", labelBn: "হিফজ লিল্লাহ", departmentSlug: "hifzul-quran" },
  { roll: "JM-1448-K014", labelBn: "কিতাবখানা", departmentSlug: "kitab-jamat" },
];

async function runWithNextCache<T>(
  keyParts: string[],
  tags: string[],
  revalidateSeconds: number,
  fetcher: () => Promise<T>
): Promise<T> {
  if (process.env.VITEST || process.env.NODE_ENV === "test") {
    return fetcher();
  }

  try {
    const cachedFn = unstable_cache(fetcher, keyParts, {
      revalidate: revalidateSeconds,
      tags,
    });
    return await cachedFn();
  } catch (err) {
    // Fallback cleanly if invoked outside a Next.js cache store,
    // while still propagating genuine DB errors to the caller fallback guard.
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("incrementalCache") || msg.includes("staticGeneration")) {
      return fetcher();
    }
    throw err;
  }
}

export function safeRevalidateTag(tag: string): void {
  if (process.env.VITEST || process.env.NODE_ENV === "test") return;
  try {
    revalidateTag(tag, "max");
  } catch {
    // Ignore when called outside Next.js request context
  }
}

export function safeRevalidatePath(path: string): void {
  if (process.env.VITEST || process.env.NODE_ENV === "test") return;
  try {
    revalidatePath(path);
  } catch {
    // Ignore when called outside Next.js request context
  }
}

export async function getCachedDepartments(): Promise<CachedDepartmentItem[]> {
  try {
    const rows = await runWithNextCache(
      ["public-departments-list"],
      ["departments"],
      300,
      () =>
        prisma.department.findMany({
          orderBy: { displayOrder: "asc" },
          select: {
            id: true,
            slug: true,
            nameBn: true,
            nameEn: true,
            durationLabel: true,
            descriptionBn: true,
            syllabusPdfUrl: true,
            displayOrder: true,
          },
        })
    );

    if (!rows || rows.length === 0) return FALLBACK_DEPARTMENTS;

    return rows.map((row) => ({
      id: String(row.id),
      slug: String(row.slug),
      nameBn: String(row.nameBn),
      nameEn: String(row.nameEn),
      durationLabel: String(row.durationLabel),
      descriptionBn: String(row.descriptionBn),
      syllabusPdfUrl: row.syllabusPdfUrl ? String(row.syllabusPdfUrl) : null,
      displayOrder: Number(row.displayOrder),
    }));
  } catch {
    return FALLBACK_DEPARTMENTS;
  }
}

export async function getCachedHomepageNotices(): Promise<CachedNoticeItem[]> {
  try {
    const rows = await runWithNextCache(
      ["public-home-notices"],
      ["notices"],
      180,
      () =>
        prisma.notice.findMany({
          orderBy: [{ isPinned: "desc" }, { publishedAt: "desc" }],
          take: 3,
          select: {
            id: true,
            titleBn: true,
            isPinned: true,
          },
        })
    );

    if (!rows || rows.length === 0) return FALLBACK_NOTICES;

    return rows.map((row) => ({
      id: String(row.id),
      titleBn: String(row.titleBn),
      isPinned: Boolean(row.isPinned),
    }));
  } catch {
    return FALLBACK_NOTICES;
  }
}

export async function getCachedDonationSummary(): Promise<CachedDonationSummary> {
  try {
    return await runWithNextCache(
      ["public-donation-summary"],
      ["donation-summary"],
      180,
      async () => {
        const [agg, grouped] = await Promise.all([
          prisma.donation.aggregate({
            where: { status: "AUTO_VERIFIED" },
            _count: { _all: true },
            _sum: { amountBdt: true },
          }),
          prisma.donation.groupBy({
            by: ["fundType"],
            where: { status: "AUTO_VERIFIED" },
            _count: { _all: true },
            _sum: { amountBdt: true },
          }),
        ]);

        return {
          verifiedCount: Number(agg._count._all ?? 0),
          totalVerifiedBdt: Number(agg._sum.amountBdt ?? 0),
          byFund: grouped.map((g) => ({
            fundType: String(g.fundType),
            count: Number(g._count._all ?? 0),
            totalBdt: Number(g._sum.amountBdt ?? 0),
          })),
        };
      }
    );
  } catch {
    return {
      verifiedCount: 0,
      totalVerifiedBdt: 0,
      byFund: [],
    };
  }
}

export async function getCachedResultsMeta(): Promise<CachedResultsMeta> {
  try {
    return await runWithNextCache(
      ["public-results-meta"],
      ["results-meta", "departments"],
      300,
      async () => {
        const [depts, termRows, studentSamples] = await Promise.all([
          prisma.department.findMany({
            orderBy: { displayOrder: "asc" },
            select: { slug: true, nameBn: true, nameEn: true },
          }),
          prisma.examResult.findMany({
            distinct: ["examTerm"],
            orderBy: { publishedAt: "desc" },
            select: { examTerm: true },
          }),
          prisma.student.findMany({
            where: { isActive: true },
            take: 3,
            orderBy: { rollNumber: "asc" },
            // Strictly non-PII summary fields only (zero phone/email/NID)
            select: {
              rollNumber: true,
              department: { select: { slug: true, nameBn: true } },
            },
          }),
        ]);

        return {
          departments:
            depts.length > 0
              ? depts.map((d) => ({
                  slug: String(d.slug),
                  nameBn: String(d.nameBn),
                  nameEn: String(d.nameEn),
                }))
              : FALLBACK_DEPARTMENTS.map((d) => ({
                  slug: d.slug,
                  nameBn: d.nameBn,
                  nameEn: d.nameEn,
                })),
          terms:
            termRows.length > 0
              ? termRows.map((t) => String(t.examTerm))
              : FALLBACK_TERMS,
          sampleRolls:
            studentSamples.length > 0
              ? studentSamples.map((s) => {
                  const preset = FALLBACK_SAMPLE_ROLLS.find(
                    (f) => f.roll.toUpperCase() === s.rollNumber.toUpperCase()
                  );
                  return (
                    preset ?? {
                      roll: String(s.rollNumber),
                      labelBn: String(s.department.nameBn),
                      departmentSlug: String(s.department.slug),
                    }
                  );
                })
              : FALLBACK_SAMPLE_ROLLS,
        };
      }
    );
  } catch {
    return {
      departments: FALLBACK_DEPARTMENTS.map((d) => ({
        slug: d.slug,
        nameBn: d.nameBn,
        nameEn: d.nameEn,
      })),
      terms: FALLBACK_TERMS,
      sampleRolls: FALLBACK_SAMPLE_ROLLS,
    };
  }
}

export async function getCachedDarulIftaInitial(): Promise<CachedDarulIftaArchive> {
  try {
    return await runWithNextCache(
      ["public-darul-ifta-initial"],
      ["darul-ifta-archive"],
      180,
      async () => {
        const where = { status: "PUBLISHED_WITH_SEAL" as const };
        const [rows, totalCount] = await Promise.all([
          prisma.fatwa.findMany({
            where,
            orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
            take: 10,
            // Strictly exclude askerPhone and internal draft relations
            select: {
              fatwaNumber: true,
              trackingCode: true,
              category: true,
              questionTitleBn: true,
              questionBodyBn: true,
              answerBodyBn: true,
              status: true,
              hijriDateLabel: true,
              publishedAt: true,
              createdAt: true,
            },
          }),
          prisma.fatwa.count({ where }),
        ]);

        const items = rows
          .map((row) => serializeForArchive(row))
          .filter((item): item is SerializedFatwaArchiveItem => item !== null);

        const safeTotal = Number(totalCount ?? items.length);
        return {
          items,
          totalCount: safeTotal,
          page: 1,
          limit: 10,
          totalPages: safeTotal === 0 ? 0 : Math.ceil(safeTotal / 10),
          query: "",
          category: null,
        };
      }
    );
  } catch {
    return {
      items: [],
      totalCount: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
      query: "",
      category: null,
    };
  }
}
