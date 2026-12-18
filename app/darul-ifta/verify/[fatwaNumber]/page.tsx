import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  ShieldCheck,
} from "lucide-react";
import { PageBanner } from "@/components/layout/PageBanner";
import { getPublishedFatwaVerifyByNumber } from "@/lib/darul-ifta/queries";

export const dynamic = "force-dynamic";

const VERIFY_FATWA_TITLE =
  "অফিশিয়াল ফতোয়া যাচাই | Official Fatwa QR Verification — জামিয়া মাদ্রাসা";
const VERIFY_FATWA_DESC =
  "জামিয়া মাদ্রাসা দারুল ইফতা বিভাগ কর্তৃক প্রকাশিত ফতোয়ার অফিশিয়াল অনলাইন QR যাচাইকরণ।";

export const metadata: Metadata = {
  title: {
    absolute: VERIFY_FATWA_TITLE,
  },
  description: VERIFY_FATWA_DESC,
};

export default async function VerifyFatwaPage({
  params,
}: {
  params: Promise<{ fatwaNumber: string }>;
}) {
  const { fatwaNumber } = await params;
  const decoded = decodeURIComponent(fatwaNumber).trim();

  let verifiedDto = null;
  let dbError = false;

  try {
    verifiedDto = await getPublishedFatwaVerifyByNumber(decoded);
  } catch (err) {
    console.error("Fatwa verification error:", err);
    dbError = true;
  }

  return (
    <div className="bg-[#F8F7F2]">
      <PageBanner
        compact
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Darul Ifta", href: "/darul-ifta" },
          { label: "Fatwa Verification" },
        ]}
        titleEn="Official Fatwa Verification"
        subtitleBn="দারুল ইফতা ভেরিফায়েড ফতোয়া QR যাচাইকরণ"
      />

      <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        {verifiedDto ? (
          <div className="rounded-2xl border border-[#E5E7EB] border-t-4 border-t-[#0B4631] bg-white p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EAF4EF] text-[#0B4631]">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-[#0B4631]">
                    ভেরিফায়েড অফিশিয়াল ফতোয়া •{" "}
                    <span className="font-ui text-base">
                      Verified Official Fatwa
                    </span>
                  </h2>
                  <p className="font-ui text-xs text-[#4B5563]">
                    Fatwa No: #{verifiedDto.fatwaNumber}
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF4EF] px-3 py-1 text-xs font-bold text-[#0B4631]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>প্রকাশিত ও সিলমোহরকৃত</span>
              </span>
            </div>

            <dl className="mt-5 divide-y divide-[#E5E7EB] text-xs sm:text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-[#4B5563]">ফতোয়া নম্বর / Fatwa No</dt>
                <dd className="font-ui font-bold text-[#0B4631]">
                  #{verifiedDto.fatwaNumber}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-[#4B5563]">বিষয় / Category</dt>
                <dd className="font-semibold text-[#8A691B]">
                  {verifiedDto.category} ({verifiedDto.categoryEn})
                </dd>
              </div>
              <div className="py-3">
                <dt className="text-[#4B5563]">মাসআলার শিরোনাম / Title</dt>
                <dd className="mt-1 font-bold text-[#1F2937]">
                  {verifiedDto.questionTitleBn}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-[#4B5563]">তারিখ / Hijri Date</dt>
                <dd className="font-medium text-[#1F2937]">
                  {verifiedDto.hijriDateLabel}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-[#4B5563]">অনুমোদন / Chief Mufti Approval</dt>
                <dd className="font-semibold text-[#0B4631]">
                  {verifiedDto.approvedByLabelBn}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <Link
                href={`/darul-ifta/${encodeURIComponent(verifiedDto.fatwaNumber)}`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B4631] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#073323]"
              >
                <span>পূর্ণাঙ্গ ফতোয়া ও কিতাব হাওয়ালা পড়ুন</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <a
                href={`/api/darul-ifta/${encodeURIComponent(verifiedDto.fatwaNumber)}/pdf`}
                download
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#0B4631] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0B4631] hover:bg-[#EAF4EF]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>PDF ডাউনলোড</span>
              </a>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#E5E7EB] border-t-4 border-t-[#C59B38] bg-white p-7 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FDF8E8] text-[#B0882C]">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-3 text-lg sm:text-xl font-bold text-[#1F2937]">
              {dbError
                ? "ডাটাবেস সংযোগ সাময়িকভাবে বিচ্ছিন্ন"
                : "অযাচাইকৃত বা অপ্রকাশিত ফতোয়া • Unverified or Unpublished Fatwa"}
            </h2>
            <p className="mt-2 text-sm text-[#4B5563]">
              {dbError
                ? "অনুগ্রহ করে কিছুক্ষণ পর পুনরায় যাচাই করুন।"
                : "প্রদত্ত ফতোয়া নম্বরটি প্রধান মুফতির সিলমোহরসহ এখনো প্রকাশিত হয়নি অথবা আমাদের আর্কাইভে পাওয়া যায়নি।"}
            </p>
            <div className="mt-6 flex justify-center">
              <Link
                href="/darul-ifta"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B4631] px-5 py-2 text-sm font-semibold text-white hover:bg-[#073323]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>দারুল ইফতা আর্কাইভে ফিরে যান</span>
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
