import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import { toBanglaDigits } from "@/lib/hijri";
import { HeroSection } from "@/components/home/HeroSection";
import { StatsStrip } from "@/components/home/StatsStrip";
import {
  ProgramsAndNotices,
  type HomeNoticeItem,
} from "@/components/home/ProgramsAndNotices";

export const revalidate = 300;

const SITE_TITLE =
  "জামিয়া মাদ্রাসা | Jamia Madrasa — ঐতিহ্যবাহী কওমি শিক্ষাপ্রতিষ্ঠান";
const SITE_DESCRIPTION =
  "দারুল উলুম দেওবন্দের আদলে প্রতিষ্ঠিত বাংলাদেশের অন্যতম ঐতিহ্যবাহী কওমি শিক্ষাপ্রতিষ্ঠান জামিয়া মাদ্রাসা। নূরানী, হিফজুল কুরআন, কিতাবখানা, দাওরায়ে হাদিস, দারুল ইফতা ও লিল্লাহ বোর্ডিং।";

export const metadata: Metadata = {
  title: {
    absolute: SITE_TITLE,
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    type: "website",
    locale: "bn_BD",
    siteName: "জামিয়া মাদ্রাসা | Jamia Madrasa",
  },
};

const FALLBACK_NOORANI_HIFZ_DESC =
  "কুরআনুল কারীমের সহীহ তিলাওয়াত, তাজবীদ শিক্ষা ও সম্পূর্ণ হিফজুল কুরআন বিভাগ।";
const FALLBACK_KITAB_DAWRA_DESC =
  "মাদ্রাসার প্রাথমিক স্তর থেকে দাওরায়ে হাদিস ও উচ্চতর ফিকহ ও ইফতা শিক্ষা বিভাগ।";

const FALLBACK_NOTICES: HomeNoticeItem[] = [
  {
    id: "fallback-notice-1",
    titleBn: "১৪৪৮ হিজরি নতুন শিক্ষাবর্ষে ভর্তি বিজ্ঞপ্তি ও নিয়মাবলী",
    isPinned: true,
  },
  {
    id: "fallback-notice-2",
    titleBn: "প্রথম সাময়িক পরীক্ষার সময়সূচি ও আসন বিন্যাস",
    isPinned: false,
  },
  {
    id: "fallback-notice-3",
    titleBn: "লিল্লাহ বোর্ডিং ও যাকাত তহবিল সহায়তা আবেদন",
    isPinned: false,
  },
];

const getCachedDepartments = unstable_cache(
  async () =>
    prisma.department.findMany({
      orderBy: { displayOrder: "asc" },
      select: {
        slug: true,
        descriptionBn: true,
        displayOrder: true,
      },
    }),
  ["home-departments"],
  { revalidate: 300, tags: ["departments"] }
);

const getCachedTopNotices = unstable_cache(
  async () =>
    prisma.notice.findMany({
      orderBy: [{ isPinned: "desc" }, { publishedAt: "desc" }],
      take: 3,
      select: {
        id: true,
        titleBn: true,
        isPinned: true,
      },
    }),
  ["home-top-notices"],
  { revalidate: 300, tags: ["notices"] }
);

const getCachedDepartmentCount = unstable_cache(
  async () => prisma.department.count(),
  ["home-department-count"],
  { revalidate: 300, tags: ["departments"] }
);

export default async function HomePage() {
  const [departmentsRes, noticesRes, countRes] = await Promise.allSettled([
    getCachedDepartments(),
    getCachedTopNotices(),
    getCachedDepartmentCount(),
  ]);

  const departments =
    departmentsRes.status === "fulfilled" ? departmentsRes.value : [];

  const nooraniHifzDept =
    departments.find((d) => d.slug.includes("hifz")) ??
    departments.find((d) => d.slug.includes("noorani")) ??
    departments.find((d) => d.displayOrder <= 2);

  const kitabDawraDept =
    departments.find(
      (d) => d.slug.includes("dawra") || d.slug.includes("takhassus")
    ) ??
    departments.find((d) => d.slug.includes("kitab")) ??
    departments.find((d) => d.displayOrder > 2);

  const nooraniHifzDescription =
    nooraniHifzDept?.descriptionBn?.trim() || FALLBACK_NOORANI_HIFZ_DESC;

  const kitabDawraDescription =
    kitabDawraDept?.descriptionBn?.trim() || FALLBACK_KITAB_DAWRA_DESC;

  const notices =
    noticesRes.status === "fulfilled" && noticesRes.value.length > 0
      ? noticesRes.value
      : FALLBACK_NOTICES;

  const activeDepartmentCount =
    countRes.status === "fulfilled" ? countRes.value : 0;
  const departmentCountLabel =
    activeDepartmentCount >= 12
      ? `${toBanglaDigits(activeDepartmentCount)}+`
      : "১২+";

  return (
    <>
      <HeroSection />
      <StatsStrip departmentCountLabel={departmentCountLabel} />
      <ProgramsAndNotices
        nooraniHifzDescription={nooraniHifzDescription}
        kitabDawraDescription={kitabDawraDescription}
        notices={notices}
      />
    </>
  );
}
