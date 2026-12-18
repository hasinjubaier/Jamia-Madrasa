import { Suspense } from "react";
import type { Metadata } from "next";
import { getCachedDepartments } from "@/lib/cache/public-queries";
import { PageBanner } from "@/components/layout/PageBanner";
import { DepartmentGrid } from "@/components/departments/DepartmentGrid";
import { HijriAcademicCalendar } from "@/components/departments/HijriAcademicCalendar";
import { SeniorFacultyGrid } from "@/components/departments/SeniorFacultyGrid";
import {
  ACADEMIC_DEPARTMENTS,
  findDepartmentContentBySlug,
  type AcademicDepartmentItem,
} from "@/lib/data/academic-content";

export const revalidate = 300;

const DEPARTMENTS_TITLE = "শিক্ষা বিভাগ ও নেসাব | Departments — জামিয়া মাদ্রাসা";
const DEPARTMENTS_DESCRIPTION =
  "জামিয়া মাদ্রাসার নূরানী ও মক্তব, হিফজুল কুরআন, কিতাবখানা ও দাওরায়ে হাদীস এবং তাখাস্সুস ফিল ফিকহ ওয়াল ইফতা বিভাগের পূর্ণাঙ্গ নেসাব ও হিজরি একাডেমিক ক্যালেন্ডার।";

export const metadata: Metadata = {
  title: {
    absolute: DEPARTMENTS_TITLE,
  },
  description: DEPARTMENTS_DESCRIPTION,
  openGraph: {
    title: DEPARTMENTS_TITLE,
    description: DEPARTMENTS_DESCRIPTION,
    type: "website",
    locale: "bn_BD",
    siteName: "জামিয়া মাদ্রাসা | Jamia Madrasa",
  },
};

function DepartmentsGridSkeleton() {
  return (
    <div
      aria-busy="true"
      className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4"
    >
      {[1, 2, 3, 4].map((n) => (
        <div
          key={n}
          className="h-80 animate-pulse rounded-xl border border-[#E5E7EB] bg-white p-6"
        >
          <div className="h-6 w-3/4 rounded bg-[#EAF4EF]" />
          <div className="mt-4 h-24 w-full rounded bg-[#F8F7F2]" />
          <div className="mt-6 h-10 w-full rounded-lg bg-[#EAF4EF]" />
        </div>
      ))}
    </div>
  );
}

async function DepartmentsStreamSection() {
  const dbDepartments = await getCachedDepartments();

  const mergedDepartments: AcademicDepartmentItem[] =
    dbDepartments.length > 0
      ? (() => {
          const matched: AcademicDepartmentItem[] = [];
          const seen = new Set<string>();

          for (const dbRow of dbDepartments) {
            const template = findDepartmentContentBySlug(dbRow.slug);
            if (!template || seen.has(template.canonicalSlug)) continue;
            seen.add(template.canonicalSlug);

            const safePdfUrl =
              dbRow.syllabusPdfUrl &&
              (dbRow.syllabusPdfUrl.startsWith("http") ||
                dbRow.syllabusPdfUrl.startsWith("/api/"))
                ? dbRow.syllabusPdfUrl
                : `/api/departments/${template.canonicalSlug}/syllabus`;

            matched.push({
              ...template,
              titleBn: dbRow.nameBn?.trim() || template.titleBn,
              titleEn: dbRow.nameEn?.trim() || template.titleEn,
              durationLabel: dbRow.durationLabel?.trim() || template.durationLabel,
              descriptionBn: dbRow.descriptionBn?.trim() || template.descriptionBn,
              syllabusPdfUrl: safePdfUrl,
            });
          }

          for (const fallback of ACADEMIC_DEPARTMENTS) {
            if (!seen.has(fallback.canonicalSlug)) {
              matched.push(fallback);
            }
          }
          return matched;
        })()
      : ACADEMIC_DEPARTMENTS;

  return <DepartmentGrid departments={mergedDepartments} />;
}

export default function DepartmentsPage() {
  return (
    <div className="bg-[#F8F7F2]">
      <PageBanner
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Departments" },
        ]}
        titleEn="Academic Departments & Curriculum"
        subtitleBn="শিক্ষা বিভাগ ও পাঠ্যক্রম (নেসাব)"
        descriptionBn="জামিয়া মাদ্রাসার ঐতিহ্যবাহী ও মানসম্মত শিক্ষা কারিকুলাম, যা কওমি মাদ্রাসা শিক্ষাবোর্ড (বেফাকুল মাদারিসিল আরাবিয়া বাংলাদেশ ও আল-হাইআতুল উলয়া) নির্দেশিত সিলেবাস অনুযায়ী পরিচালিত।"
      />
      <Suspense fallback={<DepartmentsGridSkeleton />}>
        <DepartmentsStreamSection />
      </Suspense>
      <HijriAcademicCalendar />
      <SeniorFacultyGrid />
    </div>
  );
}
