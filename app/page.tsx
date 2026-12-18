import { Suspense } from "react";
import type { Metadata } from "next";
import { toBanglaDigits } from "@/lib/hijri";
import {
  getCachedDepartments,
  getCachedHomepageNotices,
} from "@/lib/cache/public-queries";
import { HeroSection } from "@/components/home/HeroSection";
import { StatsStrip } from "@/components/home/StatsStrip";
import { ProgramsAndNotices } from "@/components/home/ProgramsAndNotices";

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

function HomeDynamicSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading programs and notices">
      <StatsStrip departmentCountLabel="১২+" />
      <div className="bg-[#F8F7F2] py-14 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-xl border border-[#E5E7EB] bg-white p-6"
            >
              <div className="h-6 w-40 rounded bg-[#EAF4EF]" />
              <div className="mt-4 h-16 w-full rounded bg-[#F8F7F2]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

async function HomeDynamicSections() {
  const [departments, notices] = await Promise.all([
    getCachedDepartments(),
    getCachedHomepageNotices(),
  ]);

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

  const activeDepartmentCount = departments.length;
  const departmentCountLabel =
    activeDepartmentCount >= 12
      ? `${toBanglaDigits(activeDepartmentCount)}+`
      : "১২+";

  return (
    <>
      <StatsStrip departmentCountLabel={departmentCountLabel} />
      <ProgramsAndNotices
        nooraniHifzDescription={nooraniHifzDescription}
        kitabDawraDescription={kitabDawraDescription}
        notices={notices}
      />
    </>
  );
}

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <Suspense fallback={<HomeDynamicSkeleton />}>
        <HomeDynamicSections />
      </Suspense>
    </>
  );
}
