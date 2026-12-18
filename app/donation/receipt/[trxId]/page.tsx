import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Download,
} from "lucide-react";
import prisma from "@/lib/prisma";
import { getBilingualHijriDate } from "@/lib/hijri";
import { DonationReceiptView } from "@/components/donation/DonationReceiptView";
import { PrintReceiptButton } from "@/components/donation/PrintReceiptButton";
import { getFundMeta } from "@/lib/validation/donation";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ trxId: string }>;
}): Promise<Metadata> {
  const { trxId } = await params;
  const cleaned = decodeURIComponent(trxId).trim();
  return {
    title: {
      absolute: `অনুদান রসিদ (${cleaned}) | Verified Receipt — জামিয়া মাদ্রাসা`,
    },
    description: `জামিয়া মাদ্রাসার শরিয়াহসম্মত যাচাইকৃত ডিজিটাল অনুদান রসিদ (${cleaned})।`,
  };
}

export default async function DonationReceiptPage({
  params,
}: {
  params: Promise<{ trxId: string }>;
}) {
  const { trxId } = await params;
  const cleaned = decodeURIComponent(trxId).trim();

  let donation: {
    receiptNo: string;
    gatewayTrxId: string | null;
    donorName: string;
    donorPhone: string;
    fundType: string;
    channel: string;
    amountBdt: number;
    smsReceiptSent: boolean;
    verificationHash: string;
    status: string;
    createdAt: Date;
  } | null = null;

  let dbError = false;

  try {
    donation = await prisma.donation.findFirst({
      where: {
        OR: [{ gatewayTrxId: cleaned }, { receiptNo: cleaned }],
      },
      // Strict privacy guard: never select donorEmail or webhookPayload
      select: {
        receiptNo: true,
        gatewayTrxId: true,
        donorName: true,
        donorPhone: true,
        fundType: true,
        channel: true,
        amountBdt: true,
        smsReceiptSent: true,
        verificationHash: true,
        status: true,
        createdAt: true,
      },
    });
  } catch (err) {
    console.error("Donation receipt lookup failed:", err);
    dbError = true;
  }

  if (!donation || donation.status !== "AUTO_VERIFIED" || !donation.gatewayTrxId) {
    const isPending = donation && donation.status === "INITIATED";
    return (
      <div className="bg-[#F8F7F2] py-16 px-4">
        <div className="mx-auto max-w-xl rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FDF8E8] text-[#B0882C]">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-serif text-2xl font-bold text-[#1F2937]">
            {dbError
              ? "Service Temporarily Unavailable"
              : isPending
                ? "Payment Verification Pending"
                : "Verified Donation Receipt Not Found"}
          </h1>
          <p className="mt-2 text-sm text-[#4B5563]">
            {dbError
              ? "ডাটাবেস সংযোগে সাময়িক সমস্যা হচ্ছে। অনুগ্রহ করে কিছুক্ষণ পর পুনরায় চেষ্টা করুন।"
              : isPending
                ? "আপনার অনুদানটি এখনো পেমেন্ট গেটওয়ে থেকে চূড়ান্তভাবে যাচাই হয়নি।"
                : `লেনদেন বা রসিদ নম্বর "${cleaned}"-এর কোনো যাচাইকৃত অনুদান রসিদ পাওয়া যায়নি।`}
          </p>
          <div className="mt-6 flex justify-center">
            <Link
              href="/donation"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B4631] hover:bg-[#073323] px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>অনুদান পাতায় ফিরে যান (Back to Donation)</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const hdrs = await headers();
  const host = hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") ?? "http";
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (host ? `${proto}://${host}` : "http://localhost:3000");

  const dateInfo = getBilingualHijriDate(donation.createdAt);
  const timeBn = new Intl.DateTimeFormat("bn-BD", {
    timeZone: "Asia/Dhaka",
    hour: "numeric",
    minute: "2-digit",
  }).format(donation.createdAt);
  const dateLabelBn = `${dateInfo.hijriBn} • ${dateInfo.gregorianBn}, ${timeBn}`;

  const fundMeta = getFundMeta(donation.fundType);

  return (
    <div className="bg-[#F8F7F2] py-8 sm:py-10 px-4 sm:px-6 lg:px-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-[820px]">
        {/* Top Breadcrumb & Action Bar (Hidden on Print) */}
        <div className="print:hidden mb-6">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 font-ui text-xs text-[#4B5563]"
          >
            <Link href="/" className="hover:text-[#0B4631]">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-[#C59B38]" aria-hidden="true" />
            <Link href="/donation" className="hover:text-[#0B4631]">
              Donation
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-[#C59B38]" aria-hidden="true" />
            <span>Verified Receipt</span>
            <ChevronRight className="h-3.5 w-3.5 text-[#C59B38]" aria-hidden="true" />
            <span className="font-semibold text-[#0B4631]">
              {donation.receiptNo}
            </span>
          </nav>

          <h1 className="mt-3 font-serif text-2xl sm:text-3xl font-bold text-[#1F2937]">
            Verified Digital Donation Receipt
          </h1>
          <p className="mt-1 text-sm sm:text-base font-medium text-[#4B5563]">
            অনলাইন অনুদান রসিদ ও নিশ্চিতকরণ
          </p>

          {/* Calm Emerald Success Bar */}
          <div className="mt-5 flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-[#0B4631]/20 bg-[#EAF4EF] p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0B4631] text-white mt-0.5">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#0B4631]">
                  জাযাকাল্লাহু খাইরান — অনুদান যাচাইকৃত •{" "}
                  <span className="font-ui">
                    JazakAllahu Khayran — Donation Verified
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-[#073323]/85">
                  আপনার অনুদানটি {fundMeta.titleBn}-এ সফলভাবে গৃহীত হয়েছে। রসিদটি
                  ডাউনলোড বা প্রিন্ট করে রাখুন।
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={`/api/donation/receipt/${encodeURIComponent(donation.gatewayTrxId)}/pdf`}
                download
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0B4631] hover:bg-[#073323] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>রসিদ ডাউনলোড (PDF)</span>
              </a>
              <PrintReceiptButton />
            </div>
          </div>
        </div>

        <DonationReceiptView
          data={{
            receiptNo: donation.receiptNo,
            gatewayTrxId: donation.gatewayTrxId,
            donorName: donation.donorName,
            donorPhone: donation.donorPhone,
            fundType: donation.fundType,
            channel: donation.channel,
            amountBdt: donation.amountBdt,
            smsReceiptSent: donation.smsReceiptSent,
            verificationHash: donation.verificationHash,
            verifyUrl: `${baseUrl}/donation/verify/${donation.verificationHash}`,
            dateLabelBn,
          }}
        />
      </div>
    </div>
  );
}
