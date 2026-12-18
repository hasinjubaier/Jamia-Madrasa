import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { PageBanner } from "@/components/layout/PageBanner";
import { lookupStudentResultsPortal } from "@/lib/results/lookup";
import { ResultsPortalClient } from "@/components/results/ResultsPortalClient";
import type {
  DemoRollChip,
  DepartmentOption,
} from "@/components/results/GuardianSearchCard";

export const dynamic = "force-dynamic";

const RESULTS_TITLE =
  "ফলাফল, হিফজ ট্র্যাকার ও অভিভাবক পোর্টাল | Exam Results — জামিয়া মাদ্রাসা";
const RESULTS_DESC =
  "জামিয়া মাদ্রাসার বার্ষিক ও সাময়িক পরীক্ষার ফলাফল, দৈনিক হিফজ ও সবক অগ্রগতি ট্র্যাকার, QR ভেরিফায়েড ডিজিটাল মার্কশিট ও অভিভাবক SMS অ্যালার্ট পোর্টাল।";

export const metadata: Metadata = {
  title: {
    absolute: RESULTS_TITLE,
  },
  description: RESULTS_DESC,
  openGraph: {
    title: RESULTS_TITLE,
    description: RESULTS_DESC,
    type: "website",
    locale: "bn_BD",
    siteName: "জামিয়া মাদ্রাসা | Jamia Madrasa",
  },
};

const FALLBACK_DEPARTMENTS: DepartmentOption[] = [
  { slug: "noorani-maktab", nameBn: "নূরানী ও মক্তব বিভাগ", nameEn: "Noorani & Maktab" },
  { slug: "hifzul-quran", nameBn: "হিফজুল কুরআন বিভাগ", nameEn: "Hifzul Quran" },
  {
    slug: "kitab-jamat",
    nameBn: "কিতাবখানা ও দাওরায়ে হাদিস",
    nameEn: "Kitabkhana & Dawra-e-Hadith",
  },
  {
    slug: "dawrah-ifta",
    nameBn: "তাখাসসুস: ইফতা ও তাফসির",
    nameEn: "Takhassus: Ifta & Tafsir",
  },
];

const DEFAULT_DEMO_ROLLS: DemoRollChip[] = [
  { roll: "JM-HIFZ-101", labelBn: "হিফজ (লাইভ)", departmentSlug: "hifzul-quran" },
  { roll: "JM-1448-H001", labelBn: "হিফজ লিল্লাহ", departmentSlug: "hifzul-quran" },
  { roll: "JM-1448-K014", labelBn: "কিতাবখানা", departmentSlug: "kitab-jamat" },
];

export default async function ResultsPage({
  searchParams,
}: {
  searchParams: Promise<{
    roll?: string;
    dept?: string;
    department?: string;
    term?: string;
  }>;
}) {
  const sp = await searchParams;
  const requestedRoll = typeof sp.roll === "string" ? sp.roll.trim() : "";
  const activeRoll = requestedRoll || "JM-HIFZ-101";
  const activeDepartment =
    typeof sp.department === "string"
      ? sp.department.trim()
      : typeof sp.dept === "string"
        ? sp.dept.trim()
        : "";
  const activeTerm = typeof sp.term === "string" ? sp.term.trim() : "";

  const [deptSettled, termSettled, lookupSettled] = await Promise.allSettled([
    prisma.department.findMany({
      orderBy: { displayOrder: "asc" },
      select: {
        slug: true,
        nameBn: true,
        nameEn: true,
      },
    }),
    prisma.examResult.findMany({
      distinct: ["examTerm"],
      orderBy: { publishedAt: "desc" },
      select: {
        examTerm: true,
      },
    }),
    lookupStudentResultsPortal({
      roll: activeRoll,
      department: activeDepartment || undefined,
      term: activeTerm || undefined,
    }),
  ]);

  const departments: DepartmentOption[] =
    deptSettled.status === "fulfilled" && deptSettled.value.length > 0
      ? deptSettled.value
      : FALLBACK_DEPARTMENTS;

  const terms: string[] =
    termSettled.status === "fulfilled" && termSettled.value.length > 0
      ? termSettled.value.map((r) => r.examTerm)
      : ["১ম সাময়িক পরীক্ষা — ১৪৪৮ হিজরি", "বার্ষিক পরীক্ষা — ১৪৪৭ হিজরি"];

  let initialData = null;
  let initialError: string | null = null;

  if (lookupSettled.status === "fulfilled") {
    if (lookupSettled.value.ok && lookupSettled.value.data) {
      initialData = lookupSettled.value.data;
    } else if (requestedRoll) {
      initialError =
        lookupSettled.value.error ??
        "উক্ত রোল নম্বরের কোনো শিক্ষার্থী খুঁজে পাওয়া যায়নি।";
    }
  }

  return (
    <div>
      <div className="print:hidden">
        <PageBanner
          overlapBottom
          breadcrumbs={[
            { label: "Home", href: "/" },
            { label: "Results" },
          ]}
          titleEn="Exam Results, Hifz Tracker & Guardian Portal"
          subtitleBn="ফলাফল, দৈনিক হিফজ ট্র্যাকার ও অভিভাবক পোর্টাল"
        />
      </div>

      <ResultsPortalClient
        departments={departments}
        terms={terms}
        demoRolls={DEFAULT_DEMO_ROLLS}
        initialRoll={activeRoll}
        initialDepartment={activeDepartment}
        initialTerm={activeTerm}
        initialData={initialData}
        initialError={initialError}
      />
    </div>
  );
}
