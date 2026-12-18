import type { Metadata } from "next";
import { PageBanner } from "@/components/layout/PageBanner";
import { searchPublishedFatwas, type SearchFatwasResult } from "@/lib/darul-ifta/search";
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

export default async function DarulIftaArchivePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  const sp = await searchParams;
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
    initialData = await searchPublishedFatwas({
      query,
      category,
      page,
      limit: 10,
    });
  } catch (err) {
    console.error("Darul Ifta archive fallback:", err);
  }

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

      <FatwaArchiveClient
        initialData={initialData}
        initialQuery={initialData.query}
        initialCategory={initialData.category ?? ""}
      />
    </div>
  );
}
