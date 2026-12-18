import { Suspense } from "react";
import type { Metadata } from "next";
import { PageBanner } from "@/components/layout/PageBanner";
import { getNoticesAndDigitalLibrary } from "@/lib/notices/queries";
import { NoticeBoardClient } from "@/components/notices/NoticeBoardClient";
import { KutubkhanaGrid } from "@/components/notices/KutubkhanaGrid";
import { BayanArchiveGrid } from "@/components/notices/BayanArchiveGrid";

export const revalidate = 300;

const NOTICES_TITLE =
  "নোটিশ বোর্ড, বিজ্ঞপ্তি ও ডিজিটাল কুতুবখানা | Notice Board — জামিয়া মাদ্রাসা";
const NOTICES_DESC =
  "জামিয়া মাদ্রাসার সাম্প্রতিক নোটিশ, ভর্তি ও পরীক্ষার বিজ্ঞপ্তি, ডিজিটাল কুতুবখানা (ইসলামী কিতাব PDF) এবং বার্ষিক মাহফিল ও উলামায়ে কেরামের বয়ান আর্কাইভ।";

export const metadata: Metadata = {
  title: {
    absolute: NOTICES_TITLE,
  },
  description: NOTICES_DESC,
  openGraph: {
    title: NOTICES_TITLE,
    description: NOTICES_DESC,
    type: "website",
    locale: "bn_BD",
    siteName: "জামিয়া মাদ্রাসা | Jamia Madrasa",
  },
};

function NoticesSkeleton() {
  return (
    <div
      aria-busy="true"
      className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8"
    >
      <div className="space-y-4">
        <div className="h-10 w-80 animate-pulse rounded-full bg-[#EAF4EF]" />
        <div className="h-32 animate-pulse rounded-xl border border-[#E5E7EB] bg-white p-6" />
        <div className="h-32 animate-pulse rounded-xl border border-[#E5E7EB] bg-white p-6" />
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 h-72 animate-pulse rounded-xl border border-[#E5E7EB] bg-white p-6" />
        <div className="lg:col-span-5 h-72 animate-pulse rounded-xl border border-[#E5E7EB] bg-white p-6" />
      </div>
    </div>
  );
}

async function NoticesAndLibraryStream() {
  const { notices, kitabs, bayans } = await getNoticesAndDigitalLibrary();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-12 lg:px-8">
      <NoticeBoardClient notices={notices} />

      {/* Bottom 55/45 Two-Column Split */}
      <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7">
          <KutubkhanaGrid kitabs={kitabs} />
        </div>
        <div className="lg:col-span-5">
          <BayanArchiveGrid bayans={bayans} />
        </div>
      </div>
    </div>
  );
}

export default function NoticesPage() {
  return (
    <div className="bg-[#F8F7F2]">
      <PageBanner
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Notice Board" },
        ]}
        titleEn="Notice Board, Circulars & Digital Archive"
        subtitleBn="নোটিশ বোর্ড, বিজ্ঞপ্তি ও ডিজিটাল আর্কাইভ"
      />

      <Suspense fallback={<NoticesSkeleton />}>
        <NoticesAndLibraryStream />
      </Suspense>
    </div>
  );
}
