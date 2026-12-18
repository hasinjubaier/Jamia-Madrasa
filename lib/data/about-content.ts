export interface MuhtamimMessageData {
  heading: string;
  quoteBn: string;
  quoteEn: string;
  scholarNameBn: string;
  scholarNameEn: string;
  designationLabel: string;
  emblemCaption: string;
}

export interface InstitutionalPillar {
  id: "heritage" | "vision" | "affiliation";
  titleEn: string;
  titleBn: string;
  tagBn: string;
  summaryBn: string;
  detailsBn: string[];
  ctaLabelBn: string;
}

export interface ShuraMember {
  serialBn: string;
  nameBn: string;
  designationBn: string;
}

export interface CampusGalleryItem {
  id: "prayer-hall" | "quiet-library" | "clean-courtyard";
  titleBn: string;
  titleEn: string;
  captionBn: string;
}

export const MUHTAMIM_MESSAGE: MuhtamimMessageData = {
  heading: "Message from the Muhtamim (মুহতামিমের বাণী)",
  quoteBn:
    "“দ্বীনি ইলম ও নৈতিক আদর্শের সমন্বয়ে এক আদর্শবান ও মুখলিস প্রজন্ম গড়ে তোলাই জামিয়া মাদ্রাসার মূল লক্ষ্য।”",
  quoteEn:
    "“Our primary goal is to nurture a sincere and competent generation rooted in authentic Islamic knowledge, Prophetic character, and selfless service to the Ummah.”",
  scholarNameBn: "মুফতি মাওলানা মুহাম্মাদ আব্দুল্লাহ",
  scholarNameEn: "Mufti Maulana Muhammad Abdullah",
  designationLabel: "মুহতামিম, জামিয়া মাদ্রাসা | Principal / Muhtamim, Jamia Madrasa",
  emblemCaption: "মুহতামিম • Muhtamim",
};

export const INSTITUTIONAL_PILLARS: InstitutionalPillar[] = [
  {
    id: "heritage",
    titleEn: "Our Heritage",
    titleBn: "প্রতিষ্ঠার ইতিহাস",
    tagBn: "ঐতিহ্য ও ইতিহাস",
    summaryBn:
      "দারুল উলুম দেওবন্দের আদলে প্রতিষ্ঠিত হয়ে সুদীর্ঘ দশক ধরে বিশুদ্ধ দ্বীনি শিক্ষা, তাজকিয়া ও সমাজের নৈতিক সংস্কারে অনন্য অবদান রেখে চলেছে জামিয়া মাদ্রাসা।",
    detailsBn: [
      "হযরত আকাবিরে দেওবন্দের ইলমী ও আধ্যাত্মিক ধারাবাহিকতায় ১৯৫৮ খ্রিস্টাব্দে (১৩৭৮ হিজরি) স্থানীয় বুযুর্গ ও দ্বীনদার মুরব্বিদের তত্ত্বাবধানে এই দ্বীনি মারকাযের ভিত্তি স্থাপিত হয়।",
      "নূরানী ও হিফজ বিভাগ থেকে শুরু হয়ে ধাপে ধাপে দাওরায়ে হাদীস (তাকমীল) ও তাখাস্সুস ফিল ফিকহ ওয়াল ইফতা বিভাগ পর্যন্ত পূর্ণাঙ্গ কওমি জামিয়ায় উন্নীত হয়েছে।",
      "প্রতি বছর শত শত আলেম, হাফেজ ও মুফতি এ প্রতিষ্ঠান থেকে ফারেগ হয়ে দেশ-বিদেশের মসজিদ, মাদ্রাসা ও সামাজিক সংস্কারের খেদমতে নিয়োজিত হচ্ছেন।",
    ],
    ctaLabelBn: "বিস্তারিত ইতিহাস",
  },
  {
    id: "vision",
    titleEn: "Vision & Mission",
    titleBn: "লক্ষ্য ও উদ্দেশ্য",
    tagBn: "মূল লক্ষ্য ও উদ্দেশ্য",
    summaryBn:
      "কুরআন-সুন্নাহর নিখাদ শিক্ষা প্রচার, দক্ষ ও মুখলিস উলামা-মাশায়েখ তৈরি, ইসলামের শাশ্বত রূপ উপস্থাপন এবং সমাজে নৈতিক জাগরণ সৃষ্টি আমাদের প্রধান লক্ষ্য।",
    detailsBn: [
      "বিশুদ্ধ আকীদা ও ফিকহে হানাফীর আলোকে কুরআন-হাদীসের গভীর পাণ্ডিত্য অর্জনকারী আলেমে দ্বীন গড়ে তোলা।",
      "অসহায় ও এতিম শিক্ষার্থীদের জন্য শতভাগ শরয়ী তামলীকসম্মত লিল্লাহ বোর্ডিং ও বিনামূল্যে থাকা-খাওয়ার সুব্যবস্থা নিশ্চিত করা।",
      "দাওয়াত, তাবলীগ, তাসাউফ ও অনলাইন দারুল ইফতার মাধ্যমে সাধারণ মুসলিম উম্মাহর দৈনন্দিন শরয়ী সমস্যার নির্ভরযোগ্য সমাধান প্রদান।",
    ],
    ctaLabelBn: "আমাদের রূপরেখা",
  },
  {
    id: "affiliation",
    titleEn: "Board Affiliation",
    titleBn: "আল-হাইআতুল উলয়া ও বেফাক স্বীকৃতি",
    tagBn: "বোর্ড অধিভুক্তি",
    summaryBn:
      "মাদ্রাসাটি সরকারি স্বীকৃতিপ্রাপ্ত সর্বোচ্চ কওমি শিক্ষাবোর্ড “আল-হাইআতুল উলয়া লিল-জামিআতিল কওমিয়া বাংলাদেশ” এবং “বেফাকুল মাদারিসিল আরাবিয়া বাংলাদেশ” (বেফাক)-এর অধিভুক্ত ও নিবন্ধিত।",
    detailsBn: [
      "দাওরায়ে হাদীস (তাকমীল) সনদ গণপ্রজাতন্ত্রী বাংলাদেশ সরকার কর্তৃক ইসলামিক স্টাডিজ ও আরবিতে মাস্টার্স সমমান হিসেবে স্বীকৃত (আল-হাইআতুল উলয়া অধিভুক্ত)।",
      "হিফজ, ইবতেদাইয়্যাহ, মুতাওয়াসসিতাহ, সানাবিয়্যাহ উলয়া ও ফযীলত জামাতের কেন্দ্রীয় পরীক্ষাসমূহ বেফাকুল মাদারিসিল আরাবিয়া বাংলাদেশের অধীনে অনুষ্ঠিত হয়।",
      "প্রতি বছর বেফাক ও আল-হাইআতুল উলয়ার কেন্দ্রীয় মেধাতালিকায় জামিয়া মাদ্রাসার শিক্ষার্থীরা শীর্ষস্থান অর্জন করে আসছে।",
    ],
    ctaLabelBn: "স্বীকৃতি ও সনদসমূহ",
  },
];

export const SHURA_MEMBERS: ShuraMember[] = [
  {
    serialBn: "১.",
    nameBn: "মুফতি মাওলানা মুহাম্মাদ আব্দুল্লাহ",
    designationBn: "সভাপতি ও মুহতামিম",
  },
  {
    serialBn: "২.",
    nameBn: "আল্লামা মাওলানা নূরুল ইসলাম",
    designationBn: "প্রধান উপদেষ্টা ও মুরব্বি",
  },
  {
    serialBn: "৩.",
    nameBn: "শায়খুল হাদীস মুফতি মাহমুদ হাসান",
    designationBn: "সদস্য ও শিক্ষা সচিব",
  },
  {
    serialBn: "৪.",
    nameBn: "মাওলানা আব্দুল আযীয",
    designationBn: "সদস্য ও অর্থ সম্পাদক",
  },
  {
    serialBn: "৫.",
    nameBn: "মুফতি আবু সাঈদ কাসেমী",
    designationBn: "সদস্য, কার্যনির্বাহী পরিষদ",
  },
  {
    serialBn: "৬.",
    nameBn: "আলহাজ্ব ডা. শফীকুর রহমান",
    designationBn: "সদস্য ও সমাজসেবক",
  },
];

export const SHURA_GOVERNANCE_NOTE =
  "জামিয়া মাদ্রাসার সকল একাডেমিক, প্রশাসনিক ও লিল্লাহ-যাকাত তহবিল সংক্রান্ত নীতিগত সিদ্ধান্ত সর্বসম্মত মজলিসে শূরা ও অডিট কমিটির মাধ্যমে পরিচালিত হয়।";

export const CAMPUS_GALLERY_ITEMS: CampusGalleryItem[] = [
  {
    id: "prayer-hall",
    titleBn: "মসজিদ ও নামাজঘর",
    titleEn: "Prayer Hall",
    captionBn: "পাঁচ ওয়াক্ত জামাত ও ইবাদতের প্রশস্ত জামিয়া মসজিদ",
  },
  {
    id: "quiet-library",
    titleBn: "সমৃদ্ধ কুতুবখানা",
    titleEn: "Quiet Library",
    captionBn: "তাফসীর, হাদীস ও ফিকহের দুর্লভ কিতাবসমৃদ্ধ দারুল মুতালাআ",
  },
  {
    id: "clean-courtyard",
    titleBn: "মাদ্রাসা প্রাঙ্গণ",
    titleEn: "Clean Courtyard",
    captionBn: "পরিচ্ছন্ন আবাসিক ভবন, দারসগাহ ও সবুজ খোলা প্রাঙ্গণ",
  },
];
