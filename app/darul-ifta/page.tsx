import { Suspense } from "react";
import type { Metadata } from "next";
import { getCachedDarulIftaInitial } from "@/lib/cache/public-queries";
import { PageBanner } from "@/components/layout/PageBanner";
import {
  searchPublishedFatwas,
  type SearchFatwasResult,
} from "@/lib/darul-ifta/search";
import { FatwaArchiveClient } from "@/components/darul-ifta/FatwaArchiveClient";

export const dynamic = "force-dynamic";

const DARUL_IFTA_TITLE =
  "অনলাইন দারুল ইফতা ও ভেরিফায়েড ফতোয়া বিভাগ | Darul Ifta — জামিয়া মাদ্রাসা";
const DARUL_IFTA_DESC =
  "জামিয়া মাদ্রাসার অভিজ্ঞ মুফতিয়ানে কিরাম কর্তৃক অনুমোদিত শরয়ী ফতোয়া আর্কাইভ, বাংলা-আরবি-ইংরেজি বহুভাষিক অনুসন্ধান ও নতুন মাসআলা জিজ্ঞাসার অনলাইন পোর্টাল।";

export const metadata: Metadata = {
  title: {
    absolute: DARUL_IFTA_TITLE,
  },
  description: DARUL_IFTA_DESC,
  openGraph: {
    title: DARUL_IFTA_TITLE,
    description: DARUL_IFTA_DESC,
    type: "website",
    locale: "bn_BD",
    siteName: "জামিয়া মাদ্রাসা | Jamia Madrasa",
  },
};

interface DarulIftaSearchParams {
  q?: string;
  category?: string;
  page?: string;
}

function DarulIftaSkeleton() {
  return (
    <div aria-busy="true" className="bg-[#F8F7F2] pb-16">
      <div className="relative z-10 mx-auto -mt-8 sm:-mt-12 md:-mt-14 max-w-5xl px-4 sm:px-6">
        <div className="h-36 animate-pulse rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-md" />
      </div>
      <div className="mx-auto mt-8 max-w-6xl px-4 sm:px-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-4">
          <div className="h-44 animate-pulse rounded-xl border border-[#E5E7EB] bg-white p-6" />
          <div className="h-44 animate-pulse rounded-xl border border-[#E5E7EB] bg-white p-6" />
        </div>
        <div className="lg:col-span-4 h-80 animate-pulse rounded-xl border border-[#E5E7EB] bg-white p-6" />
      </div>
    </div>
  );
}

async function DarulIftaStreamSection({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<DarulIftaSearchParams>;
}) {
  const sp = await searchParamsPromise;
  const query = typeof sp.q === "string" ? sp.q.trim() : "";
  const category = typeof sp.category === "string" ? sp.category.trim() : "";
  const page = typeof sp.page === "string" ? sp.page : "1";

  let initialData: SearchFatwasResult = {
    items: [],
    totalCount: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
    query,
    category: category || null,
  };

  try {
    // Use unstable_cache fast path for default /darul-ifta view; run pg_trgm for active search/filter/page
    if (!query && !category && (page === "1" || !page)) {
      initialData = await getCachedDarulIftaInitial();
    } else {
      initialData = await searchPublishedFatwas({
        query,
        category,
        page,
        limit: 10,
      });
    }
  } catch (err) {
    console.error("Darul Ifta archive fallback:", err);
  }

  return (
    <FatwaArchiveClient
      initialData={initialData}
      initialQuery={initialData.query}
      initialCategory={initialData.category ?? ""}
    />
  );
}

export default function DarulIftaArchivePage({
  searchParams,
}: {
  searchParams: Promise<DarulIftaSearchParams>;
}) {
  return (
    <div>
      <PageBanner
        overlapBottom
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Darul Ifta" },
        ]}
        titleEn="Darul Ifta & Verified Fatwa Archive"
        subtitleBn="অনলাইন দারুল ইফতা ও ভেরিফায়েড ফতোয়া বিভাগ"
      />

      <Suspense fallback={<DarulIftaSkeleton />}>
        <DarulIftaStreamSection searchParamsPromise={searchParams} />
      </Suspense>
    </div>
  );
}
