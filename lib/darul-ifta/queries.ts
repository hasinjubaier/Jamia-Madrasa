import prisma from "@/lib/prisma";
import {
  serializeForArchive,
  serializeForDetail,
  serializeForVerify,
  type SerializedFatwaArchiveItem,
  type SerializedFatwaDetailDto,
  type SerializedFatwaVerifyDto,
} from "@/lib/darul-ifta/serializer";
import { validateFatwaNumber } from "@/lib/validation/darul-ifta";

/**
 * Loads a published Fatwa document strictly enforcing status = PUBLISHED_WITH_SEAL.
 * Returns null for unpublished drafts, invalid formats, or non-existent numbers.
 */
export async function getPublishedFatwaDetailByNumber(
  rawFatwaNumber: string
): Promise<SerializedFatwaDetailDto | null> {
  const check = validateFatwaNumber(rawFatwaNumber);
  if (!check.valid) return null;

  const row = await prisma.fatwa.findFirst({
    where: {
      fatwaNumber: { equals: check.normalized, mode: "insensitive" },
      status: "PUBLISHED_WITH_SEAL",
    },
    select: {
      fatwaNumber: true,
      trackingCode: true,
      category: true,
      questionTitleBn: true,
      questionBodyBn: true,
      answerBodyBn: true,
      arabicHawalaRtl: true,
      status: true,
      hijriDateLabel: true,
      publishedAt: true,
      createdAt: true,
    },
  });

  if (!row) return null;
  return serializeForDetail(row);
}

/**
 * Loads a minimal public QR verification DTO strictly enforcing PUBLISHED_WITH_SEAL.
 * Returns null for unpublished drafts, invalid formats, or non-existent numbers.
 */
export async function getPublishedFatwaVerifyByNumber(
  rawFatwaNumber: string
): Promise<SerializedFatwaVerifyDto | null> {
  const check = validateFatwaNumber(rawFatwaNumber);
  if (!check.valid) return null;

  const row = await prisma.fatwa.findFirst({
    where: {
      fatwaNumber: { equals: check.normalized, mode: "insensitive" },
      status: "PUBLISHED_WITH_SEAL",
    },
    select: {
      fatwaNumber: true,
      trackingCode: true,
      category: true,
      questionTitleBn: true,
      questionBodyBn: true,
      status: true,
      hijriDateLabel: true,
      publishedAt: true,
      createdAt: true,
    },
  });

  if (!row) return null;
  return serializeForVerify(row);
}

/**
 * Fetches up to 3 related PUBLISHED_WITH_SEAL fatwas (same category prioritized),
 * excluding the current Fatwa number.
 */
export async function getRelatedPublishedFatwas(
  currentFatwaNumber: string,
  categoryBn: string
): Promise<SerializedFatwaArchiveItem[]> {
  const rows = await prisma.fatwa.findMany({
    where: {
      status: "PUBLISHED_WITH_SEAL",
      fatwaNumber: { not: currentFatwaNumber },
    },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take: 12,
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
  });

  const sorted = [
    ...rows.filter((r) => r.category === categoryBn),
    ...rows.filter((r) => r.category !== categoryBn),
  ].slice(0, 3);

  return sorted
    .map((r) => serializeForArchive(r))
    .filter((item): item is SerializedFatwaArchiveItem => item !== null);
}
