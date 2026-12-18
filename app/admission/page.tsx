import { Suspense } from "react";
import type { Metadata } from "next";
import { getCachedDepartments } from "@/lib/cache/public-queries";
import { PageBanner } from "@/components/layout/PageBanner";
import {
  AdmissionWizard,
  type AdmissionDepartmentOption,
} from "@/components/admission/AdmissionWizard";
import { AdmissionSidebar } from "@/components/admission/AdmissionSidebar";

export const revalidate = 300;

const ADMISSION_TITLE =
  "অনলাইন ভর্তি আবেদন | Online Admission — জামিয়া মাদ্রাসা";
const ADMISSION_DESCRIPTION =
  "শাওয়াল ১৪৪৮ হিজরি শিক্ষাবর্ষে জামিয়া মাদ্রাসার নূরানী, হিফজুল কুরআন, কিতাবখানা ও তাখাস্সুস বিভাগে অনলাইন ভর্তি আবেদন ও তাৎক্ষণিক প্রবেশপত্র ডাউনলোড।";

export const metadata: Metadata = {
  title: {
    absolute: ADMISSION_TITLE,
  },
  description: ADMISSION_DESCRIPTION,
  openGraph: {
    title: ADMISSION_TITLE,
    description: ADMISSION_DESCRIPTION,
    type: "website",
    locale: "bn_BD",
    siteName: "জামিয়া মাদ্রাসা | Jamia Madrasa",
  },
};

function AdmissionSkeleton() {
  return (
    <div
      aria-busy="true"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8 items-start"
    >
      <div className="lg:col-span-8 h-[520px] animate-pulse rounded-xl border border-[#E5E7EB] bg-white p-6" />
      <div className="lg:col-span-4 space-y-4">
        <div className="h-44 animate-pulse rounded-xl border border-[#E5E7EB] bg-white p-6" />
        <div className="h-56 animate-pulse rounded-xl border border-[#E5E7EB] bg-white p-6" />
      </div>
    </div>
  );
}

async function AdmissionWorkspaceSection() {
  const cachedDepts = await getCachedDepartments();
  const departments: AdmissionDepartmentOption[] = cachedDepts.map((d) => ({
    id: d.id,
    slug: d.slug,
    nameBn: d.nameBn,
    nameEn: d.nameEn,
  }));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8 items-start">
      <div className="lg:col-span-8">
        <AdmissionWizard departments={departments} />
      </div>
      <div className="lg:col-span-4">
        <AdmissionSidebar />
      </div>
    </div>
  );
}

export default function AdmissionPage() {
  return (
    <div className="bg-[#F8F7F2]">
      <PageBanner
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Admission" },
        ]}
        titleEn="Online Admission — Shawwal 1448 AH"
        subtitleBn="অনলাইন ভর্তি আবেদন — শাওয়াল ১৪৪৮ হিজরি"
      />

      <section
        aria-label="Admission application workspace"
        className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-12 lg:px-8"
      >
        <Suspense fallback={<AdmissionSkeleton />}>
          <AdmissionWorkspaceSection />
        </Suspense>
      </section>
    </div>
  );
}
