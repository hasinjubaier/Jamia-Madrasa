import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Feather,
  FileText,
} from "lucide-react";
import { PageBanner } from "@/components/layout/PageBanner";
import {
  getPublishedFatwaDetailByNumber,
  getRelatedPublishedFatwas,
} from "@/lib/darul-ifta/queries";
import { FatwaDocumentView } from "@/components/darul-ifta/FatwaDocumentView";
import { PrintFatwaButton } from "@/components/darul-ifta/PrintFatwaButton";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ fatwaId: string }>;
}): Promise<Metadata> {
  const { fatwaId } = await params;
  const decoded = decodeURIComponent(fatwaId).trim();
  const fatwa = await getPublishedFatwaDetailByNumber(decoded).catch(() => null);

  if (!fatwa) {
    return {
      title: {
        absolute: "ভেরিফায়েড ফতোয়া পাওয়া যায়নি | Darul Ifta — জামিয়া মাদ্রাসা",
      },
    };
  }

  return {
    title: {
      absolute: `ফতোয়া নং ${fatwa.fatwaNumber}: ${fatwa.questionTitleBn} | দারুল ইফতা — জামিয়া মাদ্রাসা`,
    },
    description: `${fatwa.category} সংক্রান্ত ভেরিফায়েড শরয়ী ফতোয়া (ফতোয়া নং ${fatwa.fatwaNumber}) — জামিয়া মাদ্রাসা দারুল ইফতা।`,
  };
}

export default async function FatwaDetailPage({
  params,
}: {
  params: Promise<{ fatwaId: string }>;
}) {
  const { fatwaId } = await params;
  const decoded = decodeURIComponent(fatwaId).trim();

  const fatwa = await getPublishedFatwaDetailByNumber(decoded);
  if (!fatwa) {
    notFound();
  }

  const related = await getRelatedPublishedFatwas(
    fatwa.fatwaNumber,
    fatwa.category
  ).catch(() => []);

  const verifyUrl = `/darul-ifta/verify/${encodeURIComponent(fatwa.fatwaNumber)}`;

  return (
    <div className="bg-[#F8F7F2] pb-16 print:bg-white print:pb-0">
      <div className="print:hidden">
        <PageBanner
          compact
          breadcrumbs={[
            { label: "Home", href: "/" },
            { label: "Darul Ifta", href: "/darul-ifta" },
            { label: `Fatwa #${fatwa.fatwaNumber}` },
          ]}
          titleEn={`Verified Fatwa Document — Fatwa #${fatwa.fatwaNumber}`}
          subtitleBn="ভেরিফায়েড ফতোয়া ও শরয়ী সিদ্ধান্ত — দারুল ইফতা"
        />
      </div>

      {/* Top Action Strip */}
      <div className="print:hidden border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/darul-ifta"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0B4631] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>ফতোয়া আর্কাইভে ফিরুন</span>
            </Link>
            <span className="hidden sm:inline text-[#E5E7EB]">|</span>
            <p className="hidden sm:block text-xs text-[#4B5563]">
              অনলাইন ভেরিফায়েড ফতোয়া আর্কাইভ •{" "}
              <span className="font-ui">Darul Ifta Verification Archive</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={`/api/darul-ifta/${encodeURIComponent(fatwa.fatwaNumber)}/pdf`}
              download
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0B4631] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#073323] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>অফিশিয়াল ফতোয়া ডাউনলোড (PDF) ↓</span>
            </a>
            <PrintFatwaButton />
          </div>
        </div>
      </div>

      {/* Main 70/30 Document + Sidebar Split */}
      <div className="mx-auto mt-8 max-w-6xl px-4 sm:px-6 print:mt-0 print:max-w-none print:px-0">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 print:block">
          {/* Left Document Column (70%) */}
          <div className="lg:col-span-8 print:w-full">
            <FatwaDocumentView fatwa={fatwa} verifyUrl={verifyUrl} />
          </div>

          {/* Right Sidebar (30%) */}
          <aside className="print:hidden lg:col-span-4 space-y-5">
            {/* Related Verified Fatwas Card */}
            <section
              aria-label="Related Verified Fatwas"
              className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
            >
              <h3 className="text-sm sm:text-base font-bold text-[#1F2937]">
                সংশ্লিষ্ট ভেরিফায়েড ফতোয়াসমূহ
                <span className="mt-0.5 block font-ui text-xs font-medium text-[#4B5563]">
                  (Related Verified Fatwas)
                </span>
              </h3>
              <p className="mt-1 text-xs text-[#4B5563]">
                {fatwa.category} সংক্রান্ত অন্যান্য অনুমোদিত ফতোয়া
              </p>

              {related.length === 0 ? (
                <p className="mt-4 text-xs text-[#4B5563]">
                  এই মুহূর্তে আরও সংশ্লিষ্ট ফতোয়া পাওয়া যায়নি।
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[#E5E7EB]">
                  {related.map((rel) => (
                    <li key={rel.fatwaNumber} className="py-3 first:pt-0 last:pb-0">
                      <Link
                        href={`/darul-ifta/${encodeURIComponent(rel.fatwaNumber)}`}
                        className="group flex items-start gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
                      >
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#EAF4EF] text-[#0B4631]">
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-ui text-[11px] font-bold text-[#0B4631]">
                            ফতোয়া নং: {rel.fatwaNumber}
                          </p>
                          <p className="mt-0.5 text-xs font-semibold text-[#1F2937] group-hover:text-[#0B4631] group-hover:underline">
                            {rel.questionTitleBn}
                          </p>
                          <span className="mt-1 inline-block rounded-full bg-[#F8F7F2] border border-[#E5E7EB] px-2 py-0.5 text-[10px] font-medium text-[#4B5563]">
                            {rel.category}
                          </span>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Ask a New Mas'alah CTA Card */}
            <section className="rounded-xl border border-[#C59B38]/40 border-t-4 border-t-[#C59B38] bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-bold text-[#1F2937]">
                <Feather className="h-4 w-4 text-[#C59B38]" aria-hidden="true" />
                <span>নতুন মাসআলা জিজ্ঞাসা করুন</span>
              </div>
              <p className="font-ui text-xs text-[#4B5563]">
                (Ask a New Mas&apos;alah)
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#4B5563]">
                আপনার দ্বীনি জিজ্ঞাসা বা জরুরি শরয়ী সমস্যার নির্ভরযোগ্য সমাধান পেতে দারুল ইফতা বিভাগে সরাসরি প্রশ্ন পাঠান।
              </p>
              <Link
                href="/darul-ifta#ask-question"
                className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B4631] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#073323] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
              >
                <span>নতুন প্রশ্ন পেশ করুন</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="font-ui text-xs opacity-90">(Ask Fatwa)</span>
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
