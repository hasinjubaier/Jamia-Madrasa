import { Suspense } from "react";
import type { Metadata } from "next";
import { getCachedResultsMeta } from "@/lib/cache/public-queries";
import { PageBanner } from "@/components/layout/PageBanner";
import { lookupStudentResultsPortal } from "@/lib/results/lookup";
import { ResultsPortalClient } from "@/components/results/ResultsPortalClient";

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

interface ResultsSearchParams {
  roll?: string;
  dept?: string;
  department?: string;
  term?: string;
}

function ResultsPortalSkeleton() {
  return (
    <div aria-busy="true" className="bg-[#F8F7F2] pb-14">
      <div className="relative z-10 mx-auto -mt-8 sm:-mt-12 md:-mt-14 max-w-5xl px-4 sm:px-6">
        <div className="h-44 animate-pulse rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-md" />
      </div>
      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 h-80 animate-pulse rounded-2xl border border-[#E5E7EB] bg-white p-6" />
        <div className="lg:col-span-6 h-80 animate-pulse rounded-2xl border border-[#E5E7EB] bg-white p-6" />
      </div>
    </div>
  );
}

async function ResultsStreamSection({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<ResultsSearchParams>;
}) {
  const sp = await searchParamsPromise;
  const requestedRoll = typeof sp.roll === "string" ? sp.roll.trim() : "";
  const activeRoll = requestedRoll || "JM-HIFZ-101";
  const activeDepartment =
    typeof sp.department === "string"
      ? sp.department.trim()
      : typeof sp.dept === "string"
        ? sp.dept.trim()
        : "";
  const activeTerm = typeof sp.term === "string" ? sp.term.trim() : "";

  const [metaSettled, lookupSettled] = await Promise.allSettled([
    getCachedResultsMeta(),
    lookupStudentResultsPortal({
      roll: activeRoll,
      department: activeDepartment || undefined,
      term: activeTerm || undefined,
    }),
  ]);

  const meta =
    metaSettled.status === "fulfilled"
      ? metaSettled.value
      : {
          departments: [],
          terms: ["১ম সাময়িক পরীক্ষা — ১৪৪৮ হিজরি"],
          sampleRolls: [],
        };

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
    <ResultsPortalClient
      departments={meta.departments}
      terms={meta.terms}
      demoRolls={meta.sampleRolls}
      initialRoll={activeRoll}
      initialDepartment={activeDepartment}
      initialTerm={activeTerm}
      initialData={initialData}
      initialError={initialError}
    />
  );
}

export default function ResultsPage({
  searchParams,
}: {
  searchParams: Promise<ResultsSearchParams>;
}) {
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

      <Suspense fallback={<ResultsPortalSkeleton />}>
        <ResultsStreamSection searchParamsPromise={searchParams} />
      </Suspense>
    </div>
  );
}
