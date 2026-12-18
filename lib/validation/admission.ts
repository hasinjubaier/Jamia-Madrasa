export type ResidentialTypeValue = "ABASHIK_BOARDING" | "ONABASHIK_DAY";

export interface AdmissionFormInput {
  studentNameBn: string;
  studentNameEn: string;
  dateOfBirth: string;
  birthRegOrNid: string;
  departmentId: string;
  departmentSlug?: string;
  residentialType: ResidentialTypeValue;
  previousMadrasa?: string;
  photoDataUrl?: string;
  guardianName: string;
  guardianRelation: string;
  guardianPhone: string;
  presentAddress: string;
  emergencyContact?: string;
  agreedToRules: boolean;
}

export type AdmissionFieldErrors = Partial<
  Record<keyof AdmissionFormInput, string>
>;

export const BD_PHONE_REGEX = /^(?:\+?880|0)1[3-9]\d{8}$/;

export function normalizeBdPhone(raw: string): string {
  const cleaned = raw.replace(/[\s\-()]/g, "");
  if (cleaned.startsWith("+880")) return cleaned;
  if (cleaned.startsWith("880")) return `+${cleaned}`;
  if (cleaned.startsWith("0")) return `+88${cleaned}`;
  return cleaned;
}

export function normalizeDigits(raw: string): string {
  const banglaMap: Record<string, string> = {
    "০": "0",
    "১": "1",
    "২": "2",
    "৩": "3",
    "৪": "4",
    "৫": "5",
    "৬": "6",
    "৭": "7",
    "৮": "8",
    "৯": "9",
  };
  return raw
    .replace(/[০-৯]/g, (ch) => banglaMap[ch] ?? ch)
    .replace(/\s+/g, "")
    .trim();
}

export function validateStep1(
  data: Partial<AdmissionFormInput>
): AdmissionFieldErrors {
  const errors: AdmissionFieldErrors = {};

  const nameBn = data.studentNameBn?.trim() ?? "";
  if (nameBn.length < 2) {
    errors.studentNameBn =
      "অনুগ্রহ করে শিক্ষার্থীর পূর্ণ নাম (বাংলায়) লিখুন। (Bangla name required)";
  }

  const nameEn = data.studentNameEn?.trim() ?? "";
  if (nameEn.length < 2 || !/^[A-Za-z.\-'\s]+$/.test(nameEn)) {
    errors.studentNameEn =
      "ইংরেজি অক্ষরে পূর্ণ নাম লিখুন। (Valid English full name required)";
  }

  const dob = data.dateOfBirth?.trim() ?? "";
  if (!dob) {
    errors.dateOfBirth =
      "শিক্ষার্থীর জন্ম তারিখ নির্বাচন করুন। (Date of Birth is required)";
  } else {
    const parsed = new Date(dob);
    const now = new Date();
    if (
      Number.isNaN(parsed.getTime()) ||
      parsed > now ||
      parsed.getFullYear() < 1985
    ) {
      errors.dateOfBirth =
        "সঠিক জন্ম তারিখ দিন। (Please enter a valid date of birth)";
    }
  }

  const regDigits = normalizeDigits(data.birthRegOrNid ?? "");
  if (!/^(?:\d{17}|\d{13}|\d{10})$/.test(regDigits)) {
    errors.birthRegOrNid =
      "সঠিক ১৭-ডিজিট জন্ম নিবন্ধন অথবা ১০/১৩/১৭-ডিজিট এনআইডি নম্বর দিন। (Valid 17-digit Birth Reg or NID required)";
  }

  if (!data.departmentId?.trim()) {
    errors.departmentId =
      "ভর্তিচ্ছু বিভাগ নির্বাচন করুন। (Please select a department)";
  }

  if (
    data.residentialType !== "ABASHIK_BOARDING" &&
    data.residentialType !== "ONABASHIK_DAY"
  ) {
    errors.residentialType =
      "আবাসিক বা অনাবাসিক ব্যবস্থা নির্বাচন করুন। (Select residential type)";
  }

  if (data.photoDataUrl) {
    const isValidImagePrefix =
      data.photoDataUrl.startsWith("data:image/jpeg;base64,") ||
      data.photoDataUrl.startsWith("data:image/png;base64,");
    // Data URL string size safety (~2.7MB max base64 for 2MB file)
    if (!isValidImagePrefix || data.photoDataUrl.length > 2_800_000) {
      errors.photoDataUrl =
        "ছবিটি JPG/PNG ফরম্যাটে সর্বোচ্চ ২ মেগাবাইট হতে হবে। (JPG/PNG up to 2MB)";
    }
  }

  return errors;
}

export function validateStep2(
  data: Partial<AdmissionFormInput>
): AdmissionFieldErrors {
  const errors: AdmissionFieldErrors = {};

  if ((data.guardianName?.trim() ?? "").length < 2) {
    errors.guardianName =
      "অভিভাবকের পূর্ণ নাম লিখুন। (Guardian full name is required)";
  }

  if (!data.guardianRelation?.trim()) {
    errors.guardianRelation =
      "অভিভাবকের সম্পর্ক নির্বাচন করুন। (Relation is required)";
  }

  const phoneClean = normalizeDigits(data.guardianPhone ?? "");
  if (!BD_PHONE_REGEX.test(phoneClean)) {
    errors.guardianPhone =
      "সঠিক বাংলাদেশি মোবাইল নম্বর দিন (+8801XXXXXXXXX অথবা 01XXXXXXXXX)। (Valid BD mobile required)";
  }

  if ((data.presentAddress?.trim() ?? "").length < 5) {
    errors.presentAddress =
      "বর্তমান ঠিকানা বিস্তারিত লিখুন। (Present address is required)";
  }

  const emergency = normalizeDigits(data.emergencyContact ?? "");
  if (emergency && !BD_PHONE_REGEX.test(emergency)) {
    errors.emergencyContact =
      "সঠিক বাংলাদেশি জরুরি নম্বর দিন অথবা খালি রাখুন। (Valid BD mobile or leave blank)";
  }

  return errors;
}

export function validateAllAdmissionFields(
  data: Partial<AdmissionFormInput>
): AdmissionFieldErrors {
  const step1 = validateStep1(data);
  const step2 = validateStep2(data);
  const errors: AdmissionFieldErrors = { ...step1, ...step2 };

  if (!data.agreedToRules) {
    errors.agreedToRules =
      "আবেদন জমা দিতে মাদ্রাসার নিয়মাবলির সাথে সম্মতি প্রদান করুন। (Please accept the declaration)";
  }

  return errors;
}
