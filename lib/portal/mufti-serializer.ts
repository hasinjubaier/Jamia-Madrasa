import { resolveCategory } from "@/lib/validation/darul-ifta";
import { maskPhonePublic } from "@/lib/validation/donation";
import {
  getFatwaStatusUiMeta,
  type FatwaStatusUiMeta,
} from "@/lib/portal/fatwa-workflow";

export interface MuftiWorkbenchFatwaDto {
  id: string;
  fatwaNumber: string;
  trackingCode: string;
  category: string;
  categoryEn: string;
  askerLabelBn: string;
  maskedAskerPhone: string;
  questionTitleBn: string;
  questionBodyBn: string;
  answerBodyBn: string;
  arabicHawalaRtl: string;
  status: string;
  statusMeta: FatwaStatusUiMeta;
  makerId: string | null;
  makerNameBn: string | null;
  checkerId: string | null;
  checkerNameBn: string | null;
  hijriDateLabel: string;
  revisionNote: string | null;
  publishedAtIso: string | null;
  createdAtIso: string;
}

export interface RawWorkbenchFatwaInput {
  id: string;
  fatwaNumber: string;
  trackingCode: string;
  category: string;
  askerName?: string | null;
  askerPhone: string;
  questionTitleBn: string;
  questionBodyBn: string;
  answerBodyBn: string | null;
  arabicHawalaRtl: string | null;
  status: string;
  makerId: string | null;
  checkerId: string | null;
  hijriDateLabel: string | null;
  publishedAt: Date | string | null;
  createdAt: Date | string;
  revisionNote?: string | null;
  maker?: { name: string; passwordHash?: string; phone?: string } | null;
  checker?: { name: string; passwordHash?: string; phone?: string } | null;
  [extraKey: string]: unknown;
}

/**
 * Strict allowlist DTO serializer for the Darul Ifta Maker-Checker workbench.
 * Never exposes raw askerPhone, passwordHash, email, or codeHash.
 */
export function serializeWorkbenchFatwa(
  raw: RawWorkbenchFatwaInput
): MuftiWorkbenchFatwaDto {
  const catMeta = resolveCategory(raw.category);
  const statusMeta = getFatwaStatusUiMeta(raw.status);

  return {
    id: String(raw.id),
    fatwaNumber: String(raw.fatwaNumber),
    trackingCode: String(raw.trackingCode),
    category: catMeta?.nameBn ?? String(raw.category),
    categoryEn: catMeta?.nameEn ?? "Islamic Jurisprudence",
    askerLabelBn: raw.askerName?.trim() || "নাম প্রকাশে অনিচ্ছুক প্রশ্নকারী",
    maskedAskerPhone: maskPhonePublic(raw.askerPhone),
    questionTitleBn: String(raw.questionTitleBn),
    questionBodyBn: String(raw.questionBodyBn),
    answerBodyBn: raw.answerBodyBn ? String(raw.answerBodyBn) : "",
    arabicHawalaRtl: raw.arabicHawalaRtl ? String(raw.arabicHawalaRtl) : "",
    status: statusMeta.status,
    statusMeta,
    makerId: raw.makerId ? String(raw.makerId) : null,
    makerNameBn: raw.maker?.name ? String(raw.maker.name) : null,
    checkerId: raw.checkerId ? String(raw.checkerId) : null,
    checkerNameBn: raw.checker?.name ? String(raw.checker.name) : null,
    hijriDateLabel: raw.hijriDateLabel?.trim() || "১৪৪৮ হিজরি",
    revisionNote: raw.revisionNote ? String(raw.revisionNote) : null,
    publishedAtIso: raw.publishedAt
      ? new Date(raw.publishedAt).toISOString()
      : null,
    createdAtIso: new Date(raw.createdAt).toISOString(),
  };
}
