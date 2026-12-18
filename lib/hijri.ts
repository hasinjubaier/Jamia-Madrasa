export interface BilingualDateInfo {
  hijriDay: number;
  hijriMonth: number;
  hijriYear: number;
  hijriBn: string;
  hijriEn: string;
  hijriAr: string;
  gregorianBn: string;
  gregorianEn: string;
  combinedUtilityLabel: string;
}

const BANGLA_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"] as const;
const ARABIC_INDIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"] as const;

const HIJRI_MONTHS_BN = [
  "মুহাররম",
  "সফর",
  "রবিউল আউয়াল",
  "রবিউস সানি",
  "জুমাদাল উলা",
  "জুমাদাল উখরা",
  "রজব",
  "শাবান",
  "রমজান",
  "শাওয়াল",
  "জিলকদ",
  "জিলহজ",
] as const;

const HIJRI_MONTHS_EN = [
  "Muharram",
  "Safar",
  "Rabi al-Awwal",
  "Rabi al-Thani",
  "Jumada al-Ula",
  "Jumada al-Ukhra",
  "Rajab",
  "Sha'ban",
  "Ramadan",
  "Shawwal",
  "Dhu al-Qi'dah",
  "Dhu al-Hijjah",
] as const;

const HIJRI_MONTHS_AR = [
  "محرم",
  "صفر",
  "ربيع الأول",
  "ربيع الآخر",
  "جمادى الأولى",
  "جمادى الآخرة",
  "رجب",
  "شعبان",
  "رمضان",
  "شوال",
  "ذو القعدة",
  "ذو الحجة",
] as const;

const GREGORIAN_MONTHS_BN = [
  "জানুয়ারি",
  "ফেব্রুয়ারি",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগস্ট",
  "সেপ্টেম্বর",
  "অক্টোবর",
  "নভেম্বর",
  "ডিসেম্বর",
] as const;

const GREGORIAN_MONTHS_EN_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function toBanglaDigits(input: number | string): string {
  return String(input).replace(/\d/g, (digit) => BANGLA_DIGITS[Number(digit)] ?? digit);
}

export function toArabicDigits(input: number | string): string {
  return String(input).replace(/\d/g, (digit) => ARABIC_INDIC_DIGITS[Number(digit)] ?? digit);
}

/**
 * Fallback arithmetic Hijri conversion (Kuwaiti tabular algorithm) when Intl
 * Islamic calendar parts are unavailable in a stripped ICU runtime.
 */
function fallbackIslamicDate(date: Date): { day: number; month: number; year: number } {
  const day = date.getUTCDate();
  const month = date.getUTCMonth();
  const year = date.getUTCFullYear();

  let m = month + 1;
  let y = year;
  if (m < 3) {
    y -= 1;
    m += 12;
  }

  const a = Math.floor(y / 100);
  let b = 2 - a + Math.floor(a / 4);
  if (y < 1583) b = 0;
  if (y === 1582) {
    if (m > 10 || (m === 10 && day > 4)) b = -10;
    else b = 0;
  }

  const jd =
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    b -
    1524;

  const iyear = 10631 / 30;
  const epochastro = 1948084;
  const shift1 = 8.01 / 60;

  let z = jd - epochastro;
  const cyc = Math.floor(z / 10631);
  z -= 10631 * cyc;
  const j = Math.floor((z - shift1) / iyear);
  const hijriYear = 30 * cyc + j;
  z -= Math.floor(j * iyear + shift1);
  let hijriMonth = Math.floor((z + 28.5001) / 29.5);
  if (hijriMonth === 13) hijriMonth = 12;
  const hijriDay = Math.max(1, Math.min(30, z - Math.floor(29.5001 * hijriMonth - 29)));

  return { day: hijriDay, month: hijriMonth, year: hijriYear };
}

function getDhakaGregorianParts(date: Date): { day: number; month: number; year: number } {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dhaka",
      year: "numeric",
      month: "numeric",
      day: "numeric",
    }).formatToParts(date);

    const day = Number(parts.find((p) => p.type === "day")?.value);
    const month = Number(parts.find((p) => p.type === "month")?.value);
    const year = Number(parts.find((p) => p.type === "year")?.value);

    if (day && month && year) {
      return { day, month, year };
    }
  } catch {
    // Fall through to UTC offset Asia/Dhaka (+06:00)
  }

  const dhakaMs = date.getTime() + 6 * 60 * 60 * 1000;
  const d = new Date(dhakaMs);
  return {
    day: d.getUTCDate(),
    month: d.getUTCMonth() + 1,
    year: d.getUTCFullYear(),
  };
}

function getHijriParts(date: Date): { day: number; month: number; year: number } {
  try {
    const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
      timeZone: "Asia/Dhaka",
      day: "numeric",
      month: "numeric",
      year: "numeric",
    }).formatToParts(date);

    const day = Number(parts.find((p) => p.type === "day")?.value);
    const month = Number(parts.find((p) => p.type === "month")?.value);
    const year = Number(parts.find((p) => p.type === "year")?.value);

    if (day >= 1 && day <= 30 && month >= 1 && month <= 12 && year >= 1300) {
      return { day, month, year };
    }
  } catch {
    // Fall back to arithmetic conversion
  }

  return fallbackIslamicDate(date);
}

/**
 * Formats the current (or supplied) date into a Bangladeshi Qawmi bilingual
 * Hijri + Gregorian label matching the TopUtilityBar design specification.
 */
export function getBilingualHijriDate(date: Date = new Date()): BilingualDateInfo {
  const hijri = getHijriParts(date);
  const greg = getDhakaGregorianParts(date);

  const hijriMonthIdx = Math.max(0, Math.min(11, hijri.month - 1));
  const gregMonthIdx = Math.max(0, Math.min(11, greg.month - 1));

  const hijriBn = `${toBanglaDigits(hijri.day)} ${HIJRI_MONTHS_BN[hijriMonthIdx]} ${toBanglaDigits(hijri.year)} হিজরি`;
  const hijriEn = `${hijri.day} ${HIJRI_MONTHS_EN[hijriMonthIdx]} ${hijri.year} AH`;
  const hijriAr = `${toArabicDigits(hijri.day)} ${HIJRI_MONTHS_AR[hijriMonthIdx]} ${toArabicDigits(hijri.year)} هـ`;

  const gregorianBn = `${toBanglaDigits(greg.day)} ${GREGORIAN_MONTHS_BN[gregMonthIdx]} ${toBanglaDigits(greg.year)} খ্রিস্টাব্দ`;
  const gregorianEn = `${greg.day} ${GREGORIAN_MONTHS_EN_SHORT[gregMonthIdx]} ${greg.year}`;

  return {
    hijriDay: hijri.day,
    hijriMonth: hijri.month,
    hijriYear: hijri.year,
    hijriBn,
    hijriEn,
    hijriAr,
    gregorianBn,
    gregorianEn,
    combinedUtilityLabel: `${hijriBn} • ${gregorianBn} | ${hijriEn} • ${gregorianEn}`,
  };
}
