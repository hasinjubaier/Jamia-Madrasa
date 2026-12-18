import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import {
  partitionLibraryItems,
  type BayanVideoItem,
  type KitabPdfItem,
} from "@/lib/library/media";

export type NoticeCategoryKey =
  | "ALL"
  | "ADMISSION_EXAM"
  | "RAMADAN_HOLIDAY"
  | "ANNUAL_MAHFIL"
  | "GENERAL";

export interface NoticeCategoryMeta {
  key: NoticeCategoryKey;
  labelBn: string;
  labelEn: string;
  aliases: string[];
}

export const NOTICE_CATEGORIES: NoticeCategoryMeta[] = [
  {
    key: "ALL",
    labelBn: "সকল নোটিশ",
    labelEn: "All Notices",
    aliases: ["all", "সকল", "সকল নোটিশ"],
  },
  {
    key: "ADMISSION_EXAM",
    labelBn: "ভর্তি ও পরীক্ষা",
    labelEn: "Admissions & Exams",
    aliases: [
      "admission_exam",
      "ভর্তি ও পরীক্ষা",
      "ভর্তি বিজ্ঞপ্তি",
      "পরীক্ষা",
      "admission",
      "exam",
      "admissions & exams",
    ],
  },
  {
    key: "RAMADAN_HOLIDAY",
    labelBn: "রমজান ও ছুটি",
    labelEn: "Ramadan & Holidays",
    aliases: [
      "ramadan_holiday",
      "রমজান ও ছুটি",
      "রমজান",
      "ছুটি",
      "ramadan",
      "holiday",
      "holidays",
      "ramadan & holidays",
    ],
  },
  {
    key: "ANNUAL_MAHFIL",
    labelBn: "বার্ষিক মাহফিল",
    labelEn: "Annual Mahfil",
    aliases: [
      "annual_mahfil",
      "বার্ষিক মাহফিল",
      "মাহফিল",
      "mahfil",
      "annual mahfil",
    ],
  },
  {
    key: "GENERAL",
    labelBn: "সাধারণ বিজ্ঞপ্তি",
    labelEn: "General",
    aliases: [
      "general",
      "সাধারণ বিজ্ঞপ্তি",
      "লিল্লাহ বোর্ডিং",
      "সাধারণ",
    ],
  },
];

export interface SerializedNoticeItem {
  id: string;
  titleBn: string;
  summaryBn: string;
  category: string;
  categoryKey: NoticeCategoryKey;
  hijriDateLabel: string;
  isPinned: boolean;
  isNew: boolean;
  publishedAtIso: string;
  pdfUrl: string;
}

export interface NoticesAndLibraryPayload {
  notices: SerializedNoticeItem[];
  kitabs: KitabPdfItem[];
  bayans: BayanVideoItem[];
}

export function resolveNoticeCategoryFilter(
  raw?: string | null
): NoticeCategoryKey {
  const cleaned = String(raw ?? "")
    .trim()
    .toLowerCase();
  if (!cleaned) return "ALL";

  for (const cat of NOTICE_CATEGORIES) {
    if (
      cat.key.toLowerCase() === cleaned ||
      cat.labelBn.toLowerCase() === cleaned ||
      cat.labelEn.toLowerCase() === cleaned ||
      cat.aliases.some((a) => a.toLowerCase() === cleaned)
    ) {
      return cat.key;
    }
  }
  return "ALL";
}

export function isNewNotice(
  publishedAt: Date | string,
  referenceDate: Date = new Date()
): boolean {
  const pub =
    publishedAt instanceof Date ? publishedAt : new Date(publishedAt);
  const refMs = referenceDate.getTime();
  const pubMs = pub.getTime();
  if (Number.isNaN(pubMs) || Number.isNaN(refMs)) return false;

  const diffMs = refMs - pubMs;
  const fourteenDaysMs = 14 * 24 * 60 * 60 * 1000;
  return diffMs >= -24 * 60 * 60 * 1000 && diffMs <= fourteenDaysMs;
}

export function sortNoticesPinnedFirst<
  T extends { isPinned: boolean; publishedAt: Date | string },
>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    if (a.isPinned !== b.isPinned) {
      return a.isPinned ? -1 : 1;
    }
    const ta = new Date(a.publishedAt).getTime();
    const tb = new Date(b.publishedAt).getTime();
    const safeA = Number.isNaN(ta) ? 0 : ta;
    const safeB = Number.isNaN(tb) ? 0 : tb;
    return safeB - safeA;
  });
}

export function filterNoticesByCategory<T extends { category: string }>(
  items: T[],
  rawCategory?: string | null
): T[] {
  const key = resolveNoticeCategoryFilter(rawCategory);
  if (key === "ALL") return items;
  return items.filter((item) => resolveNoticeCategoryFilter(item.category) === key);
}

async function runNoticesWithCache<T>(fetcher: () => Promise<T>): Promise<T> {
  if (process.env.VITEST || process.env.NODE_ENV === "test") {
    return fetcher();
  }
  try {
    const cached = unstable_cache(fetcher, ["notices-and-digital-library"], {
      revalidate: 300,
      tags: ["notices", "digital-library"],
    });
    return await cached();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("incrementalCache") || msg.includes("staticGeneration")) {
      return fetcher();
    }
    throw err;
  }
}

export async function getNoticesAndDigitalLibrary(): Promise<NoticesAndLibraryPayload> {
  try {
    return await runNoticesWithCache(async () => {
      const [rawNotices, rawLibrary] = await Promise.all([
        prisma.notice.findMany({
          orderBy: [{ isPinned: "desc" }, { publishedAt: "desc" }],
          select: {
            id: true,
            titleBn: true,
            summaryBn: true,
            category: true,
            hijriDateLabel: true,
            isPinned: true,
            publishedAt: true,
          },
        }),
        prisma.digitalLibraryItem.findMany({
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            type: true,
            titleBn: true,
            authorOrSpeaker: true,
            thumbnailUrl: true,
            resourceUrl: true,
            metaLabel: true,
            createdAt: true,
          },
        }),
      ]);

      const sortedNotices = sortNoticesPinnedFirst(rawNotices);
      const notices: SerializedNoticeItem[] = sortedNotices.map((n) => ({
        id: String(n.id),
        titleBn: String(n.titleBn),
        summaryBn: String(n.summaryBn),
        category: String(n.category),
        categoryKey: resolveNoticeCategoryFilter(n.category),
        hijriDateLabel: String(n.hijriDateLabel),
        isPinned: Boolean(n.isPinned),
        isNew: isNewNotice(n.publishedAt),
        publishedAtIso: n.publishedAt.toISOString(),
        pdfUrl: `/api/notices/${encodeURIComponent(n.id)}/pdf`,
      }));

      const { kitabs, bayans } = partitionLibraryItems(rawLibrary);
      return { notices, kitabs, bayans };
    });
  } catch {
    return {
      notices: [],
      kitabs: [],
      bayans: [],
    };
  }
}
