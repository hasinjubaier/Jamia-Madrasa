import { toBanglaDigits } from "@/lib/hijri";

/**
 * Standard 52.5 Tola Silver Nisab benchmark in Bangladesh (BDT).
 */
export const NISAB_THRESHOLD_BDT = 105_000;

export interface ZakatCalculationInput {
  cashAndBank: number;
  goldAndSilver: number;
  businessAssets: number;
  debts: number;
}

export interface ZakatCalculationResult {
  cashAndBank: number;
  goldAndSilver: number;
  businessAssets: number;
  debts: number;
  totalAssets: number;
  netZakatableWealth: number;
  nisabThresholdBdt: number;
  isEligible: boolean;
  payableZakatBdt: number;
}

function sanitizeAmount(value: unknown): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(num);
}

/**
 * Pure, deterministic Bangladesh Nisab & 2.5% Zakat calculation engine.
 * - Sanitizes NaN, Infinity, and negative inputs to 0.
 * - Clamps net wealth at 0 when debts exceed total assets.
 * - Returns 0 payable Zakat when net wealth is strictly below Nisab.
 */
export function calculateZakat(
  input: ZakatCalculationInput
): ZakatCalculationResult {
  const cashAndBank = sanitizeAmount(input.cashAndBank);
  const goldAndSilver = sanitizeAmount(input.goldAndSilver);
  const businessAssets = sanitizeAmount(input.businessAssets);
  const debts = sanitizeAmount(input.debts);

  const totalAssets = cashAndBank + goldAndSilver + businessAssets;
  const netZakatableWealth = Math.max(0, totalAssets - debts);
  const isEligible = netZakatableWealth >= NISAB_THRESHOLD_BDT;
  const payableZakatBdt = isEligible
    ? Math.round(netZakatableWealth * 0.025)
    : 0;

  return {
    cashAndBank,
    goldAndSilver,
    businessAssets,
    debts,
    totalAssets,
    netZakatableWealth,
    nisabThresholdBdt: NISAB_THRESHOLD_BDT,
    isEligible,
    payableZakatBdt,
  };
}

/**
 * Formats an integer BDT amount using South Asian/Indian numbering commas (e.g. 5,00,000).
 */
export function formatBdtNumberEn(amount: number): string {
  const safe = sanitizeAmount(amount);
  return new Intl.NumberFormat("en-IN").format(safe);
}

export function formatBdtNumberBn(amount: number): string {
  return toBanglaDigits(formatBdtNumberEn(amount));
}

const EN_ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const EN_TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function twoDigitsEn(n: number): string {
  if (n < 20) return EN_ONES[n] ?? "";
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return ones > 0 ? `${EN_TENS[tens]} ${EN_ONES[ones]}` : EN_TENS[tens];
}

function numberToEnglishWords(n: number): string {
  if (n === 0) return "Zero";
  const parts: string[] = [];
  const crore = Math.floor(n / 10_000_000);
  let rem = n % 10_000_000;
  const lakh = Math.floor(rem / 100_000);
  rem %= 100_000;
  const thousand = Math.floor(rem / 1_000);
  rem %= 1_000;
  const hundred = Math.floor(rem / 100);
  const units = rem % 100;

  if (crore > 0) parts.push(`${numberToEnglishWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitsEn(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitsEn(thousand)} Thousand`);
  if (hundred > 0) parts.push(`${EN_ONES[hundred]} Hundred`);
  if (units > 0) parts.push(twoDigitsEn(units));

  return parts.join(" ").trim();
}

const BN_NUMBERS_0_99: string[] = [
  "শূন্য", "এক", "দুই", "তিন", "চার", "পাঁচ", "ছয়", "সাত", "আট", "নয়",
  "দশ", "এগারো", "বারো", "তেরো", "চৌদ্দ", "পনেরো", "ষোল", "সতেরো", "আঠারো", "উনিশ",
  "বিশ", "একুশ", "বাইশ", "তেইশ", "চব্বিশ", "পঁচিশ", "ছাব্বিশ", "সাতাশ", "আঠাশ", "ঊনত্রিশ",
  "ত্রিশ", "একত্রিশ", "বত্রিশ", "তেত্রিশ", "চৌত্রিশ", "পঁয়ত্রিশ", "ছত্রিশ", "সাঁইত্রিশ", "আটত্রিশ", "ঊনচল্লিশ",
  "চল্লিশ", "একচল্লিশ", "বিয়াল্লিশ", "তেতাল্লিশ", "চুয়াল্লিশ", "পঁয়তাল্লিশ", "ছেচল্লিশ", "সাতচল্লিশ", "আটচল্লিশ", "ঊনপঞ্চাশ",
  "পঞ্চাশ", "একান্ন", "বাহান্ন", "তিপ্পান্ন", "চুয়ান্ন", "পঞ্চান্ন", "ছাপ্পান্ন", "সাতান্ন", "আটান্ন", "ঊনষাট",
  "ষাট", "একষট্টি", "বাষট্টি", "তেষট্টি", "চৌষট্টি", "পঁয়ষট্টি", "ছেষট্টি", "সাতষট্টি", "আটষট্টি", "ঊনসত্তর",
  "সত্তর", "একাত্তর", "বাহাত্তর", "তিয়াত্তর", "চুয়াত্তর", "পঁচাত্তর", "ছিয়াত্তর", "সাতাত্তর", "আটাত্তর", "ঊনআশি",
  "আশি", "একাশি", "বিরাশি", "তিরাশি", "চুরাশি", "পঁচাশি", "ছিয়াশি", "সাতাশি", "আটাশি", "ঊননব্বই",
  "নব্বই", "একানব্বই", "বিরানব্বই", "তিরানব্বই", "চুরানব্বই", "পঁচানব্বই", "ছিয়ানব্বই", "সাতানব্বই", "আটানব্বই", "নিরানব্বই",
];

function numberToBanglaWords(n: number): string {
  if (n === 0) return BN_NUMBERS_0_99[0];
  const parts: string[] = [];
  const crore = Math.floor(n / 10_000_000);
  let rem = n % 10_000_000;
  const lakh = Math.floor(rem / 100_000);
  rem %= 100_000;
  const thousand = Math.floor(rem / 1_000);
  rem %= 1_000;
  const hundred = Math.floor(rem / 100);
  const units = rem % 100;

  if (crore > 0) parts.push(`${numberToBanglaWords(crore)} কোটি`);
  if (lakh > 0) parts.push(`${BN_NUMBERS_0_99[lakh]} লক্ষ`);
  if (thousand > 0) parts.push(`${BN_NUMBERS_0_99[thousand]} হাজার`);
  if (hundred > 0) parts.push(`${BN_NUMBERS_0_99[hundred]} শত`);
  if (units > 0) parts.push(BN_NUMBERS_0_99[units]);

  return parts.join(" ").trim();
}

/**
 * Converts an integer BDT amount into official bilingual receipt words.
 */
export function amountToWordsBdt(amount: number): {
  bn: string;
  en: string;
} {
  const safe = sanitizeAmount(amount);
  return {
    bn: `${numberToBanglaWords(safe)} টাকা মাত্র`,
    en: `${numberToEnglishWords(safe)} Taka Only`,
  };
}
