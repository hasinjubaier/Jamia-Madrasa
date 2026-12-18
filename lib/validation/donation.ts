import {
  BD_PHONE_REGEX,
  normalizeBdPhone,
  normalizeDigits,
} from "@/lib/validation/admission";

export const SHARIAH_FUND_TYPES = [
  "LILLAH_BOARDING",
  "ZAKAT_FITRAH_TAMLIK",
  "MOSQUE_CONSTRUCTION",
  "GENERAL_SADAQAH",
] as const;

export type ShariahFundType = (typeof SHARIAH_FUND_TYPES)[number];

export const ONLINE_PAYMENT_CHANNELS = [
  "BKASH",
  "NAGAD",
  "ROCKET",
  "SSLCOMMERZ_CARD",
] as const;

export type OnlinePaymentChannel = (typeof ONLINE_PAYMENT_CHANNELS)[number];

export interface FundOptionMeta {
  type: ShariahFundType;
  titleEn: string;
  titleBn: string;
  descriptionBn: string;
  priorityBadgeBn?: string;
  receiptLabelBn: string;
  shariahNoteBn: string;
}

export const FUND_OPTIONS: FundOptionMeta[] = [
  {
    type: "LILLAH_BOARDING",
    titleEn: "Lillah Boarding — Orphan Meal Sponsor",
    titleBn: "লিল্লাহ বোর্ডিং — এতিম ছাত্রের খোরাকি",
    descriptionBn: "এতিম ও দুস্থ ছাত্রদের আবাসন, আহার ও শিক্ষা খরচ।",
    priorityBadgeBn: "অগ্রাধিকার খাত",
    receiptLabelBn: "LILLAH BOARDING • লিল্লাহ বোর্ডিং",
    shariahNoteBn:
      "আপনার দানকৃত অর্থ সরাসরি এতিম ও অসহায় আবাসিক শিক্ষার্থীদের খোরাকি ও আবাসন খাতে ব্যয় হবে।",
  },
  {
    type: "ZAKAT_FITRAH_TAMLIK",
    titleEn: "Zakat & Fitrah Fund — Shariah Tamlik",
    titleBn: "যাকাত ও ফিতরা তহবিল — শরয়ি তামলীক",
    descriptionBn: "শতভাগ শরয়ি বিধিমোতাবেক হকদারদের মাঝে বণ্টন।",
    receiptLabelBn: "ZAKAT TAMLIK • শরয়ি যাকাত তামলীক",
    shariahNoteBn:
      "শরয়ি তামলীক নীতিমালা অনুসরণে এই তহবিল কেবল যাকাত গ্রহণের উপযুক্ত দরিদ্র ও এতিম শিক্ষার্থীদের মালিকানায় প্রদান করা হয়; কোনো নির্মাণ কাজে ব্যয় হয় না।",
  },
  {
    type: "MOSQUE_CONSTRUCTION",
    titleEn: "Mosque & Construction Fund",
    titleBn: "মসজিদ ও মাদ্রাসা নির্মাণ তহবিল",
    descriptionBn: "মাদ্রাসার নতুন ভবন ও মসজিদ সম্প্রসারণ কাজ।",
    receiptLabelBn: "MOSQUE CONSTRUCTION • মসজিদ ও নির্মাণ",
    shariahNoteBn:
      "সদকায়ে জারিয়াহ হিসেবে এই অর্থ কেবল মসজিদ, দারসগাহ ও ছাত্রাবাস অবকাঠামো উন্নয়নে সংরক্ষিত থাকে।",
  },
  {
    type: "GENERAL_SADAQAH",
    titleEn: "General Sadaqah & Welfare",
    titleBn: "সাধারণ সদকা ও জনকল্যাণ তহবিল",
    descriptionBn: "সাধারণ দান ও জরুরি জনকল্যাণমূলক খাত।",
    receiptLabelBn: "GENERAL SADAQAH • সাধারণ সদকা",
    shariahNoteBn:
      "সাধারণ সদকা তহবিল শিক্ষার্থীদের চিকিৎসা, জরুরি সহায়তা ও দ্বীনি প্রকাশনা কাজে ব্যয় হয়।",
  },
];

export interface ChannelOptionMeta {
  channel: OnlinePaymentChannel;
  labelEn: string;
  labelBn: string;
  verifiedBadgeText: string;
  brandDotColor: string;
}

export const PAYMENT_CHANNELS: ChannelOptionMeta[] = [
  {
    channel: "BKASH",
    labelEn: "bKash",
    labelBn: "বিকাশ",
    verifiedBadgeText: "bKash Verified",
    brandDotColor: "#E2136E",
  },
  {
    channel: "NAGAD",
    labelEn: "Nagad",
    labelBn: "নগদ",
    verifiedBadgeText: "Nagad Verified",
    brandDotColor: "#F6921E",
  },
  {
    channel: "ROCKET",
    labelEn: "Rocket",
    labelBn: "রকেট",
    verifiedBadgeText: "Rocket Verified",
    brandDotColor: "#8C3494",
  },
  {
    channel: "SSLCOMMERZ_CARD",
    labelEn: "Cards / SSLCommerz",
    labelBn: "কার্ড / ব্যাংক",
    verifiedBadgeText: "SSLCommerz Verified",
    brandDotColor: "#0B4631",
  },
];

export const MIN_DONATION_BDT = 10;
export const MAX_DONATION_BDT = 5_000_000;

export interface DonationFormInput {
  fundType: ShariahFundType;
  amountBdt: number;
  donorName: string;
  donorPhone: string;
  donorEmail?: string;
  channel: OnlinePaymentChannel;
  smsReceiptSent: boolean;
}

export type DonationFieldErrors = Partial<Record<keyof DonationFormInput, string>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateDonationInput(
  input: Partial<DonationFormInput>
): DonationFieldErrors {
  const errors: DonationFieldErrors = {};

  if (
    !input.fundType ||
    !SHARIAH_FUND_TYPES.includes(input.fundType as ShariahFundType)
  ) {
    errors.fundType =
      "অনুগ্রহ করে অনুদানের শরয়ি তহবিল নির্বাচন করুন। (Select valid fund)";
  }

  const rawAmount = Number(input.amountBdt);
  if (
    !Number.isFinite(rawAmount) ||
    !Number.isInteger(rawAmount) ||
    rawAmount < MIN_DONATION_BDT ||
    rawAmount > MAX_DONATION_BDT
  ) {
    errors.amountBdt = `অনুদানের পরিমাণ সর্বনিম্ন ৳১০ থেকে সর্বোচ্চ ৳৫০,০০,০০০ হতে হবে। (Amount must be between ৳${MIN_DONATION_BDT} and ৳${MAX_DONATION_BDT})`;
  }

  if ((input.donorName?.trim() ?? "").length < 2) {
    errors.donorName =
      "অনুগ্রহ করে দাতার পূর্ণ নাম লিখুন। (Donor name is required)";
  }

  const cleanPhone = normalizeDigits(input.donorPhone ?? "");
  if (!BD_PHONE_REGEX.test(cleanPhone)) {
    errors.donorPhone =
      "সঠিক বাংলাদেশি মোবাইল নম্বর দিন (+8801XXXXXXXXX অথবা 01XXXXXXXXX)। (Valid BD mobile required)";
  }

  const cleanEmail = input.donorEmail?.trim() ?? "";
  if (cleanEmail && !EMAIL_REGEX.test(cleanEmail)) {
    errors.donorEmail =
      "সঠিক ইমেইল ঠিকানা লিখুন অথবা খালি রাখুন। (Valid email or leave blank)";
  }

  if (
    !input.channel ||
    !ONLINE_PAYMENT_CHANNELS.includes(input.channel as OnlinePaymentChannel)
  ) {
    errors.channel =
      "পেমেন্ট মাধ্যম নির্বাচন করুন। (Select a valid payment channel)";
  }

  return errors;
}

export function getImpactMessageBn(
  fundType: ShariahFundType,
  amountBdt: number
): string {
  if (fundType === "LILLAH_BOARDING") {
    if (amountBdt >= 3000) {
      const students = Math.floor(amountBdt / 3000);
      return `৳ ${amountBdt.toLocaleString("en-IN")} = ${students} জন এতিম ছাত্রের ১ মাসের সম্পূর্ণ খোরাকি ও বোর্ডিং খরচ (${students} Orphan Student Monthly Sponsor)`;
    }
    return `৳ ${amountBdt.toLocaleString("en-IN")} = এতিম ও দুস্থ ছাত্রদের লিল্লাহ বোর্ডিং আহার ও আবাসন সহায়তা`;
  }
  if (fundType === "ZAKAT_FITRAH_TAMLIK") {
    return `শতভাগ শরয়ি তামলীক: আপনার যাকাত পৃথক খাতে সংরক্ষিত হয়ে কেবল হকদার দরিদ্র শিক্ষার্থীদের মালিকানায় পৌঁছাবে।`;
  }
  if (fundType === "MOSQUE_CONSTRUCTION") {
    return `সদকায়ে জারিয়াহ: আপনার দান সরাসরি মসজিদ ও মাদ্রাসার অবকাঠামো নির্মাণে ব্যবহৃত হবে (যাকাতমুক্ত তহবিল)।`;
  }
  return `সাধারণ সদকা ও কল্যাণ: মাদ্রাসার শিক্ষার্থীদের চিকিৎসা ও সার্বিক দ্বীনি কল্যাণে ব্যয়িত হবে।`;
}

/**
 * Masks a Bangladeshi phone number for public receipt & QR verification views.
 * Example: `+8801712345678` -> `+880 1712-XXXXXX`
 */
export function maskPhonePublic(rawPhone: string): string {
  const normalized = normalizeBdPhone(normalizeDigits(rawPhone));
  if (normalized.startsWith("+880") && normalized.length >= 13) {
    const operatorPrefix = normalized.slice(4, 8);
    return `+880 ${operatorPrefix}-XXXXXX`;
  }
  return "+880 17XX-XXXXXX";
}

export function getFundMeta(type: string): FundOptionMeta {
  return (
    FUND_OPTIONS.find((item) => item.type === type) ?? FUND_OPTIONS[0]
  );
}

export function getChannelMeta(channel: string): ChannelOptionMeta {
  return (
    PAYMENT_CHANNELS.find((item) => item.channel === channel) ??
    PAYMENT_CHANNELS[0]
  );
}
