import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { PageBanner } from "@/components/layout/PageBanner";
import {
  AdmissionWizard,
  type AdmissionDepartmentOption,
} from "@/components/admission/AdmissionWizard";
import { AdmissionSidebar } from "@/components/admission/AdmissionSidebar";
import { ACADEMIC_DEPARTMENTS } from "@/lib/data/academic-content";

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

export default async function AdmissionPage() {
  const [departmentsRes] = await Promise.allSettled([
    prisma.department.findMany({
      orderBy: { displayOrder: "asc" },
      select: {
        id: true,
        slug: true,
        nameBn: true,
        nameEn: true,
      },
    }),
  ]);

  const departments: AdmissionDepartmentOption[] =
    departmentsRes.status === "fulfilled" && departmentsRes.value.length > 0
      ? departmentsRes.value
      : ACADEMIC_DEPARTMENTS.map((dept) => ({
          id: dept.canonicalSlug,
          slug: dept.canonicalSlug,
          nameBn: dept.titleBn,
          nameEn: dept.titleEn,
        }));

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
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8 items-start">
          <div className="lg:col-span-8">
            <AdmissionWizard departments={departments} />
          </div>
          <div className="lg:col-span-4">
            <AdmissionSidebar />
          </div>
        </div>
      </section>
    </div>
  );
}
