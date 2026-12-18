import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import {
  clampPagination,
  normalizeSearchQuery,
  resolveCategoryFilter,
  stripArabicTashkeel,
} from "@/lib/validation/darul-ifta";
import {
  serializeForArchive,
  type SerializedFatwaArchiveItem,
} from "@/lib/darul-ifta/serializer";

export interface SearchFatwasInput {
  query?: string | null;
  category?: string | null;
  page?: number | string | null;
  limit?: number | string | null;
}

export interface SearchFatwasResult {
  items: SerializedFatwaArchiveItem[];
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
  query: string;
  category: string | null;
}

const TRANSLITERATION_SYNONYMS: Record<string, string[]> = {
  zakat: ["যাকাত", "الزكاة", "fitrah"],
  jakat: ["যাকাত", "الزكاة"],
  fitrah: ["ফিতরা", "যাকাত"],
  salam: ["সালাম", "السلم", "অনলাইন"],
  ecommerce: ["অনলাইন", "ব্যবসা"],
  online: ["অনলাইন", "বাইয়ে সালাম", "السلم"],
  business: ["ব্যবসা", "মুয়ামালাত", "التجارة"],
  commerce: ["ব্যবসা", "মুয়ামালাত", "ক্রয়"],
  namaz: ["নামাজ", "সালাত", "صلى"],
  salah: ["নামাজ", "সালাত", "الصلاة"],
  salat: ["নামাজ", "সালাত", "الصلاة"],
  tarawih: ["তারাবীহ", "التراويح"],
  train: ["ট্রেন", "যানবাহন"],
  wudu: ["অজু", "الوضوء"],
  oju: ["অজু", "الوضوء"],
  taharat: ["তাহারাত", "পবিত্রতা", "النجاسة"],
  purity: ["পবিত্রতা", "তাহারাত"],
  nikah: ["বিবাহ", "দেনমোহর"],
  mahr: ["দেনমোহর", "المهر"],
  mohr: ["দেনমোহর", "المهر"],
  marriage: ["বিবাহ", "দেনমোহর", "পারিবারিক"],
  talaq: ["তালাক", "পারিবারিক"],
  hidayah: ["الهداية"],
  hindiyyah: ["الهندية"],
  alamgiri: ["الهندية"],
  muhtar: ["المحتار"],
  lillah: ["লিল্লাহ", "বোর্ডিং"],
  orphan: ["এতিম", "লিল্লাহ"],
};

export function expandMultilingualSearchTerms(rawQuery: string): {
  primary: string;
  arabicClean: string;
  synonyms: string[];
} {
  const { query } = normalizeSearchQuery(rawQuery);
  const arabicClean = stripArabicTashkeel(query);
  const synonymSet = new Set<string>();

  const tokens = query.toLowerCase().split(/[\s\-_,]+/).filter(Boolean);
  for (const tok of tokens) {
    const mapped = TRANSLITERATION_SYNONYMS[tok];
    if (mapped) {
      for (const word of mapped) {
        synonymSet.add(word);
      }
    }
  }

  return {
    primary: query,
    arabicClean: arabicClean || query,
    synonyms: Array.from(synonymSet).slice(0, 3),
  };
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

interface RawSearchFatwaRow {
  fatwaNumber: string;
  trackingCode: string;
  category: string;
  questionTitleBn: string;
  questionBodyBn: string;
  answerBodyBn: string | null;
  arabicHawalaRtl: string | null;
  status: string;
  hijriDateLabel: string | null;
  publishedAt: Date | null;
  createdAt: Date;
}

/**
 * Executes multilingual fuzzy search powered strictly by Neon PostgreSQL pg_trgm
 * (`word_similarity`, `similarity`, `ILIKE` + Arabic Tashkeel normalization).
 * NEVER uses Meilisearch or Redis, and ALWAYS enforces PUBLISHED_WITH_SEAL in SQL WHERE.
 */
export async function searchPublishedFatwas(
  input: SearchFatwasInput
): Promise<SearchFatwasResult> {
  const { page, limit, offset } = clampPagination(input.page, input.limit);
  const { query } = normalizeSearchQuery(input.query);
  const catFilter = resolveCategoryFilter(input.category);

  if (!catFilter.valid) {
    return {
      items: [],
      totalCount: 0,
      page,
      limit,
      totalPages: 0,
      query,
      category: null,
    };
  }

  const categoryBn = catFilter.categoryBn ?? null;

  // Fast path when search box is empty: browse latest published fatwas by category
  if (!query) {
    const where: Prisma.FatwaWhereInput = {
      status: "PUBLISHED_WITH_SEAL",
      ...(categoryBn ? { category: categoryBn } : {}),
    };

    const [rows, totalCount] = await Promise.all([
      prisma.fatwa.findMany({
        where,
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        skip: offset,
        take: limit,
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
      .map((r) => serializeForArchive(r))
      .filter((item): item is SerializedFatwaArchiveItem => item !== null);

    return {
      items,
      totalCount,
      page,
      limit,
      totalPages: totalCount === 0 ? 0 : Math.ceil(totalCount / limit),
      query: "",
      category: categoryBn,
    };
  }

  // Strictly parameterized Neon pg_trgm multilingual query
  const { primary, arabicClean, synonyms } = expandMultilingualSearchTerms(query);
  const primaryLike = `%${escapeLikePattern(primary)}%`;
  const arabicLike = `%${escapeLikePattern(arabicClean)}%`;
  const syn1 = synonyms[0] ?? primary;
  const syn2 = synonyms[1] ?? primary;
  const synLike1 = `%${escapeLikePattern(syn1)}%`;
  const synLike2 = `%${escapeLikePattern(syn2)}%`;

  const categorySql = categoryBn
    ? Prisma.sql`AND f."category" = ${categoryBn}`
    : Prisma.empty;

  const matchPredicate = Prisma.sql`
    CAST(f."status" AS TEXT) = 'PUBLISHED_WITH_SEAL'
    ${categorySql}
    AND (
      f."fatwaNumber" ILIKE ${primaryLike} ESCAPE '\'
      OR f."questionTitleBn" ILIKE ${primaryLike} ESCAPE '\'
      OR f."questionBodyBn" ILIKE ${primaryLike} ESCAPE '\'
      OR COALESCE(f."answerBodyBn", '') ILIKE ${primaryLike} ESCAPE '\'
      OR translate(COALESCE(f."arabicHawalaRtl", ''), 'ًٌٍَُِّْٰ', '') ILIKE ${arabicLike} ESCAPE '\'
      OR COALESCE(f."arabicHawalaRtl", '') ILIKE ${primaryLike} ESCAPE '\'
      OR f."questionTitleBn" ILIKE ${synLike1} ESCAPE '\'
      OR COALESCE(f."answerBodyBn", '') ILIKE ${synLike1} ESCAPE '\'
      OR translate(COALESCE(f."arabicHawalaRtl", ''), 'ًٌٍَُِّْٰ', '') ILIKE ${synLike2} ESCAPE '\'
      OR word_similarity(${primary}, f."questionTitleBn") >= 0.22
      OR word_similarity(${primary}, f."questionBodyBn") >= 0.24
      OR word_similarity(${primary}, COALESCE(f."answerBodyBn", '')) >= 0.24
      OR similarity(${primary}, f."fatwaNumber") >= 0.35
      OR word_similarity(${arabicClean}, translate(COALESCE(f."arabicHawalaRtl", ''), 'ًٌٍَُِّْٰ', '')) >= 0.24
    )
  `;

  const [rows, countRows] = await Promise.all([
    prisma.$queryRaw<RawSearchFatwaRow[]>(Prisma.sql`
      SELECT
        f."fatwaNumber",
        f."trackingCode",
        f."category",
        f."questionTitleBn",
        f."questionBodyBn",
        f."answerBodyBn",
        f."arabicHawalaRtl",
        CAST(f."status" AS TEXT) AS "status",
        f."hijriDateLabel",
        f."publishedAt",
        f."createdAt"
      FROM "Fatwa" f
      WHERE ${matchPredicate}
      ORDER BY
        CASE WHEN f."fatwaNumber" ILIKE ${primaryLike} ESCAPE '\' THEN 2.0 ELSE 0.0 END
        + CASE WHEN f."questionTitleBn" ILIKE ${primaryLike} ESCAPE '\' THEN 1.5 ELSE 0.0 END
        + GREATEST(
            word_similarity(${primary}, f."questionTitleBn"),
            word_similarity(${primary}, COALESCE(f."answerBodyBn", '')),
            word_similarity(${arabicClean}, translate(COALESCE(f."arabicHawalaRtl", ''), 'ًٌٍَُِّْٰ', ''))
          ) DESC,
        f."publishedAt" DESC NULLS LAST,
        f."createdAt" DESC
      LIMIT ${limit}
      OFFSET ${offset}
    `),
    prisma.$queryRaw<Array<{ total: number }>>(Prisma.sql`
      SELECT COUNT(*)::int AS total
      FROM "Fatwa" f
      WHERE ${matchPredicate}
    `),
  ]);

  const totalCount = Number(countRows[0]?.total ?? 0);
  const items = rows
    .map((r) => serializeForArchive(r))
    .filter((item): item is SerializedFatwaArchiveItem => item !== null);

  return {
    items,
    totalCount,
    page,
    limit,
    totalPages: totalCount === 0 ? 0 : Math.ceil(totalCount / limit),
    query,
    category: categoryBn,
  };
}
