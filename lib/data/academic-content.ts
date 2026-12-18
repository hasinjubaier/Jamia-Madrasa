export type CanonicalDepartmentSlug =
  | "noorani"
  | "hifz"
  | "kitabkhana"
  | "takhassus";

export interface AcademicDepartmentItem {
  canonicalSlug: CanonicalDepartmentSlug;
  dbSlugs: string[];
  titleEn: string;
  titleBn: string;
  durationLabel: string;
  descriptionBn: string;
  descriptionEn: string;
  topicsBn: string[];
  syllabusPdfUrl: string;
  boardAlignmentBn: string;
  boardAlignmentEn: string;
  curriculumSubjects: {
    nameBn: string;
    nameEn: string;
    kitabsOrFocus: string;
  }[];
}

export interface HijriCalendarStep {
  stepNumberBn: string;
  titleBn: string;
  periodBn: string;
  descriptionBn: string;
}

export interface FacultyProfile {
  nameBn: string;
  designationBn: string;
  qualificationBn: string;
  departmentBn: string;
}

export const ACADEMIC_DEPARTMENTS: AcademicDepartmentItem[] = [
  {
    canonicalSlug: "noorani",
    dbSlugs: ["noorani", "noorani-maktab"],
    titleEn: "Noorani & Maktab",
    titleBn: "নূরানী ও মক্তব",
    durationLabel: "মেয়াদ: ৩ বছর (3 Years)",
    descriptionBn:
      "কুরআনুল কারীমের সহীহ তিলাওয়াত, তাজবীদ, মাসনূন দুআ ও প্রাথমিক ইসলামী শিক্ষা এবং বাংলা-ইংরেজি-গণিতের সমন্বিত ভিত্তি।",
    descriptionEn:
      "Foundational Quran recitation with Tajweed, daily Masnoon Duas, basic Fiqh & Aqeedah alongside primary Bangla, English, and Mathematics.",
    topicsBn: ["তাজবীদ", "আমপারা", "আকাইদ ও মাসায়েল", "ইসলামী আদব"],
    syllabusPdfUrl: "/api/departments/noorani/syllabus",
    boardAlignmentBn: "নূরানী তা'লীমুল কুরআন বোর্ড ও বেফাক প্রাথমিক মানদণ্ড অনুযায়ী পরিচালিত",
    boardAlignmentEn: "Aligned with Noorani Talimul Quran Board & Befaq Primary Standards",
    curriculumSubjects: [
      {
        nameBn: "কায়েদা ও তাজবীদ",
        nameEn: "Noorani Qaida & Tajweed Basics",
        kitabsOrFocus: "Harf Makharij, Madd, Ghunnah, and fluent Quran Nazirah",
      },
      {
        nameBn: "আমপারা ও কুরআন মাজীদ নাযেরা",
        nameEn: "Ampara & Complete Quran Nazirah",
        kitabsOrFocus: "Juz Amma memorization + full 30-para fluent recitation",
      },
      {
        nameBn: "আকাইদ, মাসনূন দুআ ও আদব",
        nameEn: "Aqeedah, Masnoon Duas & Islamic Adab",
        kitabsOrFocus: "Talimul Islam (Part 1-2), Wudu & Salah practical training",
      },
      {
        nameBn: "সাধারণ শিক্ষা (বাংলা, ইংরেজি, গণিত)",
        nameEn: "Primary General Studies",
        kitabsOrFocus: "Bangla literacy, English basics, and Arithmetic (Class 1-3 equivalent)",
      },
    ],
  },
  {
    canonicalSlug: "hifz",
    dbSlugs: ["hifz", "hifzul-quran"],
    titleEn: "Hifzul Quran",
    titleBn: "হিফজুল কুরআন",
    durationLabel: "মেয়াদ: ৩–৪ বছর (3-4 Years)",
    descriptionBn:
      "সম্পূর্ণ কুরআনুল কারীম তাজবীদের সাথে হিফজ ও মুখস্থকরণ, আমুখতা ও দৈনিক সবক অনুশীলন।",
    descriptionEn:
      "Complete 30-Juz Quran memorization with Tajweed mastery, daily Sabaq, Sat Sabaq, Amukhta revision, and Mashq under expert Huffaz.",
    topicsBn: ["সবক ও আমুখতা", "তাজবীদ চর্চা", "হুসনে সওত", "হিফজুল কুরআন"],
    syllabusPdfUrl: "/api/departments/hifz/syllabus",
    boardAlignmentBn: "বেফাকুল মাদারিসিল আরাবিয়া বাংলাদেশ (হিফজ বিভাগ) কেন্দ্রীয় পরীক্ষা",
    boardAlignmentEn: "Prepared for Befaqul Madarisil Arabia Bangladesh Central Hifz Exam",
    curriculumSubjects: [
      {
        nameBn: "দৈনিক সবক ও সাত সবক",
        nameEn: "Daily Sabaq & Sat Sabaq",
        kitabsOrFocus: "New daily memorization + last 7 days continuous fluency review",
      },
      {
        nameBn: "আমুখতা ও দাওর",
        nameEn: "Amukhta & Full Quran Dawr",
        kitabsOrFocus: "Systematic revision of memorized Paras (1 to 3 Paras daily)",
      },
      {
        nameBn: "তাজবীদ ও হুসনে সওত মাশক",
        nameEn: "Tajweed & Husn-e-Sawt Practice",
        kitabsOrFocus: "Hafs 'an Asim articulation rules & Tarawih leadership readiness",
      },
      {
        nameBn: "প্রাথমিক মাসআলা ও সাধারণ পাঠ",
        nameEn: "Essential Fiqh & Core Literacy",
        kitabsOrFocus: "Salah rulings, Masnoon Adhkar, and essential Bangla/Math",
      },
    ],
  },
  {
    canonicalSlug: "kitabkhana",
    dbSlugs: ["kitabkhana", "kitab-jamat"],
    titleEn: "Kitabkhana & Dawra-e-Hadith",
    titleBn: "কিতাবখানা ও দাওরায়ে হাদিস",
    durationLabel: "মেয়াদ: ৮ বছর (1-8 Years)",
    descriptionBn:
      "প্রাথমিক কিতাব থেকে দাওরায়ে হাদীস (মাস্টার্স সমমান) পর্যন্ত উলূমে আরাবিয়াহ ও শরীয়াহ শিক্ষা।",
    descriptionEn:
      "Comprehensive 8-year Dars-e-Nizami progression from Nahw-Sarf to Sihah Sittah (Dawrah-e-Hadith, Master's equivalent).",
    topicsBn: ["হাদিস ও উসূল", "ফিকহ ও উসূল", "তাফসির", "আরবি সাহিত্য"],
    syllabusPdfUrl: "/api/departments/kitabkhana/syllabus",
    boardAlignmentBn: "বেফাক (ইবতেদাইয়্যাহ–ফযীলত) ও আল-হাইআতুল উলয়া (দাওরায়ে হাদীস)",
    boardAlignmentEn: "Aligned with Befaqul Madaris (up to Fazilat) & Al-Haiatul Ulya (Takmil)",
    curriculumSubjects: [
      {
        nameBn: "আরবি ব্যাকরণ ও সাহিত্য (মীযান–জালালাইন)",
        nameEn: "Arabic Grammar, Rhetoric & Literature",
        kitabsOrFocus: "Mizanus Sarf, Nahw Mir, Hidayatun Nahw, Kafiyah, Sharh-e-Jami, Mukhtasarul Ma'ani",
      },
      {
        nameBn: "ফিকহ ও উসূলে ফিকহ",
        nameEn: "Islamic Jurisprudence & Legal Theory",
        kitabsOrFocus: "Nurul Idah, Quduri, Kanzud Daqaiq, Al-Hidayah (1-4), Usulush Shashi, Nurul Anwar",
      },
      {
        nameBn: "তাফসীর ও উসূলে তাফসীর",
        nameEn: "Quranic Exegesis & Sciences",
        kitabsOrFocus: "Tarjumatul Quran, Tafsir al-Jalalayn, Al-Fawzul Kabir, Baydawi",
      },
      {
        nameBn: "দাওরায়ে হাদীস (সিহাহ সিত্তাহ)",
        nameEn: "Dawrah-e-Hadith (Takmil / Sihah Sittah)",
        kitabsOrFocus: "Sahih al-Bukhari, Sahih Muslim, Sunan Abi Dawud, Jami at-Tirmidhi, Nasai, Ibn Majah",
      },
    ],
  },
  {
    canonicalSlug: "takhassus",
    dbSlugs: ["takhassus", "dawrah-ifta"],
    titleEn: "Takhassus: Ifta & Tafsir",
    titleBn: "তাখাসসুস / ইফতা ও তাফসির",
    durationLabel: "মেয়াদ: ১–২ বছর (1-2 Years)",
    descriptionBn:
      "উচ্চতর ফিকহ, ফতোয়া গবেষণা, কুরআন-তাফসীর ও ইসলামী অর্থনীতি ও আইন শাস্ত্রে গভীর গবেষণা।",
    descriptionEn:
      "Post-Takmil specialization in Hanafi Fiqh, Fatwa drafting with classical Arabic Kitab Hawala, contemporary Islamic finance, and Tafsir research.",
    topicsBn: ["উচ্চতর ফিকহ ও ইফতা", "তাফসির গবেষণা", "রিসালাহ লিখন"],
    syllabusPdfUrl: "/api/departments/takhassus/syllabus",
    boardAlignmentBn: "দাওরায়ে হাদীস (তাকমীল) উত্তীর্ণ মেধাবী ফারেগীনদের জন্য উচ্চতর গবেষণা বিভাগ",
    boardAlignmentEn: "Postgraduate Specialization for Dawrah-e-Hadith (Takmil) Graduates",
    curriculumSubjects: [
      {
        nameBn: "উসূলে ইফতা ও ফতোয়া অনুশীলন",
        nameEn: "Principles of Ifta & Fatwa Drafting",
        kitabsOrFocus: "Sharh Uqud Rasmil Mufti, Raddul Muhtar (Fatawa Shami), Fatawa Alamgiri",
      },
      {
        nameBn: "তুলনামূলক ফিকহ ও সমকালীন মাসায়িল",
        nameEn: "Comparative Fiqh & Contemporary Rulings",
        kitabsOrFocus: "Islamic Banking, Zakat Tamlik, Waqf, Medical & E-Commerce Fiqh",
      },
      {
        nameBn: "উচ্চতর তাফসীর ও ইলমে হাদীস গবেষণা",
        nameEn: "Advanced Tafsir & Hadith Research",
        kitabsOrFocus: "Ahkamul Quran (Jassas), Ruhul Ma'ani, Fathul Bari, Umdatul Qari",
      },
      {
        nameBn: "থিসিস ও রিসালাহ লিখন",
        nameEn: "Academic Dissertation (Risalah)",
        kitabsOrFocus: "Mandatory supervised Arabic/Bangla research treatise & Darul Ifta practicum",
      },
    ],
  },
];

export const HIJRI_ACADEMIC_CALENDAR: HijriCalendarStep[] = [
  {
    stepNumberBn: "১",
    titleBn: "১. শাওয়াল ভর্তি",
    periodBn: "শাওয়াল ৭ – ১৫",
    descriptionBn: "নতুন শিক্ষাবর্ষ ভর্তি ও ক্লাস শুরু",
  },
  {
    stepNumberBn: "২",
    titleBn: "২. ১ম সাময়িক পরীক্ষা",
    periodBn: "রবিউস সানি",
    descriptionBn: "প্রথম পর্ব মূল্যায়ন ও পরীক্ষা",
  },
  {
    stepNumberBn: "৩",
    titleBn: "৩. ২য় সাময়িক পরীক্ষা",
    periodBn: "জমাদিউস সানি",
    descriptionBn: "দ্বিতীয় পর্ব মূল্যায়ন ও পরীক্ষা",
  },
  {
    stepNumberBn: "৪",
    titleBn: "৪. বার্ষিক ও বোর্ড পরীক্ষা",
    periodBn: "শাবান",
    descriptionBn: "বেফাক ও আল-হাইআতুল উলয়া বোর্ড পরীক্ষা",
  },
  {
    stepNumberBn: "৫",
    titleBn: "৫. রমজান ও ঈদ ছুটি",
    periodBn: "রমজান – শাওয়াল ৬",
    descriptionBn: "পবিত্র রমজানুল মুবারক ও ঈদুল ফিতরের ছুটি",
  },
];

export const SENIOR_FACULTY_MEMBERS: FacultyProfile[] = [
  {
    nameBn: "মুফতি মাওলানা মুহাম্মাদ আব্দুল্লাহ",
    designationBn: "শায়খুল হাদীস ও মুহতামিম",
    qualificationBn: "দাওরায়ে হাদীস ও ইফতা, দারুল উলুম দেওবন্দ",
    departmentBn: "দাওরায়ে হাদীস (তাকমীল)",
  },
  {
    nameBn: "মাওলানা হাফেজ ইসমাইল হোসেন",
    designationBn: "নাযেমে তা'লীমাত ও মুহাদ্দিস",
    qualificationBn: "এম.এ কামিল (হাদীস) ও তাখাস্সুস ফিল হাদীস",
    departmentBn: "কিতাবখানা ও তা'লীমাত বিভাগ",
  },
  {
    nameBn: "মুফতি মাহমুদ হাসান",
    designationBn: "প্রধান মুফতি, দারুল ইফতা",
    qualificationBn: "উচ্চতর ইফতা ও ফিকহ গবেষক",
    departmentBn: "দারুল ইফতা ও তাখাস্সুস",
  },
  {
    nameBn: "মাওলানা কারী আব্দুল কাইয়ুম",
    designationBn: "প্রধান ক্বারী, নূরানী ও হিফজ বিভাগ",
    qualificationBn: "উচ্চতর তাজবীদ ও কিরআত বিশারদ (ইজাজাহপ্রাপ্ত)",
    departmentBn: "নূরানী ও হিফজুল কুরআন",
  },
];

const SLUG_MAP = new Map<string, AcademicDepartmentItem>();
for (const item of ACADEMIC_DEPARTMENTS) {
  for (const s of item.dbSlugs) {
    SLUG_MAP.set(s, item);
  }
}

export function findDepartmentContentBySlug(
  slug: string
): AcademicDepartmentItem | undefined {
  return SLUG_MAP.get(slug.toLowerCase());
}
