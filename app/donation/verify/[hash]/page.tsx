import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import prisma from "@/lib/prisma";
import { PageBanner } from "@/components/layout/PageBanner";
import { formatVerificationCode } from "@/lib/crypto";
import { getBilingualHijriDate } from "@/lib/hijri";
import { formatBdtNumberBn, formatBdtNumberEn } from "@/lib/zakat";
import { getChannelMeta, getFundMeta } from "@/lib/validation/donation";

const VERIFY_DONATION_TITLE =
  "অনুদান রসিদ যাচাই | Donation Receipt Verification — জামিয়া মাদ্রাসা";
const VERIFY_DONATION_DESC =
  "জামিয়া মাদ্রাসার লিল্লাহ বোর্ডিং, যাকাত ও সদকা তহবিলের অনুদান রসিদ অনলাইন QR যাচাইকরণ।";

export const metadata: Metadata = {
  title: {
    absolute: VERIFY_DONATION_TITLE,
  },
  description: VERIFY_DONATION_DESC,
};

export default async function VerifyDonationPage({
  params,
}: {
  params: Promise<{ hash: string }>;
}) {
  const { hash } = await params;
  const cleanHash = decodeURIComponent(hash).trim();

  let donation: {
    receiptNo: string;
    gatewayTrxId: string | null;
    fundType: string;
    amountBdt: number;
    channel: string;
    status: string;
    verificationHash: string;
    createdAt: Date;
  } | null = null;

  let dbError = false;

  try {
    donation = await prisma.donation.findUnique({
      where: { verificationHash: cleanHash },
      // Strict privacy guard: ZERO phone, email, or webhook payload selected
      select: {
        receiptNo: true,
        gatewayTrxId: true,
        fundType: true,
        amountBdt: true,
        channel: true,
        status: true,
        verificationHash: true,
        createdAt: true,
      },
    });
  } catch (err) {
    console.error("Donation verification lookup error:", err);
    dbError = true;
  }

  const isVerified = donation && donation.status === "AUTO_VERIFIED";

  return (
    <div className="bg-[#F8F7F2]">
      <PageBanner
        compact
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Lillah Donation", href: "/donation" },
          { label: "Receipt Verification" },
        ]}
        titleEn="Donation Receipt Verification"
        subtitleBn="অনুদান রসিদ ও তহবিল অনলাইন যাচাইকরণ"
      />

      <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        {isVerified && donation ? (
          <div className="rounded-2xl border border-[#E5E7EB] border-t-4 border-t-[#0B4631] bg-white p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-3 border-b border-[#E5E7EB] pb-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EAF4EF] text-[#0B4631]">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#0B4631]">
                  ভেরিফায়েড অনুদান রসিদ •{" "}
                  <span className="font-ui">Verified Donation Receipt</span>
                </h2>
                <p className="font-ui text-xs text-[#4B5563]">
                  Verification Code: {formatVerificationCode(donation.verificationHash)}
                </p>
              </div>
            </div>

            <dl className="mt-5 divide-y divide-[#E5E7EB] text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-[#4B5563]">রসিদ নম্বর / Receipt No</dt>
                <dd className="font-ui font-bold text-[#1F2937]">
                  {donation.receiptNo}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-[#4B5563]">শরয়ি তহবিল / Fund Type</dt>
                <dd className="font-semibold text-[#0B4631]">
                  {getFundMeta(donation.fundType).titleBn}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-[#4B5563]">পরিমাণ / Amount</dt>
                <dd className="font-bold text-[#0B4631]">
                  ৳ {formatBdtNumberBn(donation.amountBdt)} (৳{" "}
                  {formatBdtNumberEn(donation.amountBdt)})
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-[#4B5563]">মাধ্যম / Channel</dt>
                <dd className="font-ui font-semibold text-[#1F2937]">
                  {getChannelMeta(donation.channel).verifiedBadgeText}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-[#4B5563]">তারিখ / Date</dt>
                <dd className="font-medium text-[#1F2937]">
                  {getBilingualHijriDate(donation.createdAt).hijriBn} •{" "}
                  {getBilingualHijriDate(donation.createdAt).gregorianEn}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-[#4B5563]">অবস্থা / Status</dt>
                <dd>
                  <span className="inline-flex items-center rounded-full border border-[#0B4631]/25 bg-[#EAF4EF] px-3 py-0.5 text-xs font-bold text-[#0B4631]">
                    AUTO-VERIFIED • বৈধ
                  </span>
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex items-start gap-2 rounded-lg border border-[#C59B38]/30 bg-[#FDF8E8] p-3 text-xs text-[#8A691B]">
              <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                দাতার গোপনীয়তা রক্ষার্থে মোবাইল নম্বর, ইমেইল এবং গেটওয়ে পেলোড
                সর্বসাধারণের যাচাই পাতায় গোপন রাখা হয়েছে।
              </span>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              {donation.gatewayTrxId && (
                <Link
                  href={`/donation/receipt/${encodeURIComponent(donation.gatewayTrxId)}`}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B4631] hover:bg-[#073323] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors"
                >
                  <span>পূর্ণাঙ্গ রসিদ দেখুন (View Receipt)</span>
                </Link>
              )}
              <Link
                href="/donation"
                className="inline-flex min-h-[44px] items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0B4631] hover:underline"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>অনুদান পাতায় ফিরে যান</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-serif text-2xl font-bold text-[#1F2937]">
              {dbError
                ? "Verification Temporarily Unavailable"
                : "Receipt Not Verified"}
            </h2>
            <p className="mt-2 text-sm text-[#4B5563]">
              {dbError
                ? "ডাটাবেস সংযোগে সাময়িক সমস্যা হচ্ছে। অনুগ্রহ করে কিছুক্ষণ পর পুনরায় চেষ্টা করুন।"
                : "প্রদত্ত QR ভেরিফিকেশন কোডটি সঠিক নয় অথবা এই অনুদানটি এখনো সম্পন্ন হয়নি।"}
            </p>
            <div className="mt-6 flex justify-center">
              <Link
                href="/donation"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B4631] hover:bg-[#073323] px-5 py-2.5 text-sm font-semibold text-white transition-colors"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>অনুদান পাতায় যান</span>
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
