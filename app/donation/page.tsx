import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";
import prisma from "@/lib/prisma";
import { PageBanner } from "@/components/layout/PageBanner";
import { DonationWorkspace } from "@/components/donation/DonationWorkspace";

export const revalidate = 300;

const DONATION_TITLE =
  "দান, যাকাত ও লিল্লাহ বোর্ডিং তহবিল | Lillah Donation — জামিয়া মাদ্রাসা";
const DONATION_DESCRIPTION =
  "শতভাগ শরয়ি তামলীক অনুযায়ী জামিয়া মাদ্রাসার লিল্লাহ বোর্ডিং, যাকাত ও ফিতরা, মসজিদ নির্মাণ এবং সাধারণ সদকা তহবিলে অনলাইনে নিরাপদে দান করুন।";

export const metadata: Metadata = {
  title: {
    absolute: DONATION_TITLE,
  },
  description: DONATION_DESCRIPTION,
  openGraph: {
    title: DONATION_TITLE,
    description: DONATION_DESCRIPTION,
    type: "website",
    locale: "bn_BD",
    siteName: "জামিয়া মাদ্রাসা | Jamia Madrasa",
  },
};

export default async function DonationPage() {
  let verifiedCount = 0;
  let totalVerifiedBdt = 0;

  try {
    const agg = await prisma.donation.aggregate({
      where: { status: "AUTO_VERIFIED" },
      _count: { _all: true },
      _sum: { amountBdt: true },
    });
    verifiedCount = agg._count._all ?? 0;
    totalVerifiedBdt = agg._sum.amountBdt ?? 0;
  } catch (err) {
    console.error("Donation aggregate fallback:", err);
  }

  return (
    <div className="bg-[#F8F7F2]">
      <PageBanner
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Lillah Donation" },
        ]}
        titleEn="Lillah Boarding, Zakat & Sadaqah Fund"
        subtitleBn="দান, যাকাত ও লিল্লাহ বোর্ডিং তহবিল"
        actions={
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C59B38]/65 bg-[#073323]/65 px-4 py-1.5 text-xs font-medium text-[#FDF8E8]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#C59B38]" aria-hidden="true" />
              <span>শতভাগ শরয়ি তামলীক • 100% Shariah Compliant Tamlik</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C59B38]/65 bg-[#073323]/65 px-4 py-1.5 text-xs font-medium text-[#FDF8E8]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#C59B38]" aria-hidden="true" />
              <span>বার্ষিক অডিটকৃত স্বচ্ছ তহবিল • Annual Audited Transparent Fund</span>
            </span>
          </div>
        }
      />

      <section
        aria-label="Donation and Zakat calculator workspace"
        className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-12 lg:px-8"
      >
        <DonationWorkspace
          verifiedCount={verifiedCount}
          totalVerifiedBdt={totalVerifiedBdt}
        />
      </section>
    </div>
  );
}
