import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  CreditCard,
  Lock,
  Mail,
  Phone,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { PageBanner } from "@/components/layout/PageBanner";

export const dynamic = "force-static";

const PRIVACY_TITLE =
  "গোপনীয়তা নীতিমালা ও শরয়ি শর্তাবলি | Privacy Policy — জামিয়া মাদ্রাসা";
const PRIVACY_DESC =
  "জামিয়া মাদ্রাসার অপ্রাপ্তবয়স্ক শিক্ষার্থী ডেটা সুরক্ষা (AES-256-GCM এনক্রিপশন), শরয়ি লিল্লাহ ও যাকাত তামলীক নীতিমালা এবং নিরাপদ পেমেন্ট ও রিফান্ড শর্তাবলি।";

export const metadata: Metadata = {
  title: {
    absolute: PRIVACY_TITLE,
  },
  description: PRIVACY_DESC,
  openGraph: {
    title: PRIVACY_TITLE,
    description: PRIVACY_DESC,
    type: "website",
    locale: "bn_BD",
    siteName: "জামিয়া মাদ্রাসা | Jamia Madrasa",
  },
};

const POLICY_PILLARS = [
  {
    icon: Lock,
    titleBn: "১. অপ্রাপ্তবয়স্ক শিক্ষার্থী ডেটা সুরক্ষা",
    titleEn: "Minor Student Data Privacy",
    points: [
      {
        leadBn: "AES-256-GCM এনক্রিপশন:",
        bodyBn:
          "শিক্ষার্থীর জন্ম নিবন্ধন, অভিভাবকের এনআইডি ও ব্যক্তিগত তথ্য ডাটাবেসে সম্পূর্ণ এনক্রিপ্টেড অবস্থায় সুরক্ষিত রাখা হয়।",
      },
      {
        leadBn: "পাবলিক এক্সপোজার নিয়ন্ত্রণ:",
        bodyBn:
          "রোল বা ফলাফল অনুসন্ধান (/results) ও QR যাচাই পেজে কোনো শিক্ষার্থীর ব্যক্তিগত মোবাইল, ঠিকানা বা জন্ম নিবন্ধন নম্বর প্রকাশ করা হয় না।",
      },
      {
        leadBn: "অভিভাবক অ্যাক্সেস নিয়ন্ত্রণ:",
        bodyBn:
          "গেটপাস, বোর্ডিং ও ছুটির বিবরণ কেবল নিবন্ধিত অভিভাবকের মোবাইল ভেরিফিকেশন ও অনুমোদিত উস্তাদের মাধ্যমেই পরিচালিত হয়।",
      },
      {
        leadBn: "ছবি ও মিডিয়া সুরক্ষা:",
        bodyBn:
          "শিক্ষার্থীর পাসপোর্ট ছবি বা কোনো সংবেদনশীল তথ্য অভিভাবকের অনুমতি ছাড়া বাণিজ্যিক বা অপ্রাসঙ্গিক প্রচারে ব্যবহৃত হয় না।",
      },
      {
        leadBn: "ডেটা সংরক্ষণ নীতিমালা:",
        bodyBn:
          "শিক্ষাজীবন শেষে অপ্রাপ্তবয়স্ক শিক্ষার্থীদের ব্যক্তিগত রেকর্ড কেবল প্রাতিষ্ঠানিক সনদ যাচাই ও আইনি প্রয়োজনে সংরক্ষিত রাখা হয়।",
      },
    ],
  },
  {
    icon: Scale,
    titleBn: "২. শরয়ি লিল্লাহ ও যাকাত নীতিমালা",
    titleEn: "Shariah Lillah & Zakat Policy",
    points: [
      {
        leadBn: "শতভাগ শরয়ি তামলীক:",
        bodyBn:
          "যাকাত, ফিতরা ও কাফফারার অর্থ শরীয়তের নির্ধারিত হকদার (গরিব ও এতিম ছাত্র) ব্যতীত অন্য কোনো খাতে ব্যয় করা হয় না।",
      },
      {
        leadBn: "স্বতন্ত্র তহবিল ব্যবস্থাপনা:",
        bodyBn:
          "লিল্লাহ বোর্ডিং ও যাকাত তহবিল সাধারণ নির্মাণ তহবিল থেকে সম্পূর্ণ ভিন্ন অ্যাকাউন্ট ও ডিজিটাল লেজারে সংরক্ষিত থাকে।",
      },
      {
        leadBn: "উলামা ও শরয়ি বোর্ড অডিট:",
        bodyBn:
          "মাদ্রাসার সিনিয়র মুফতি প্যানেল ও শায়খুল হাদিসের সমন্বয়ে গঠিত শরয়ি বোর্ড দ্বারা নিয়মিত বণ্টন পদ্ধতি নিরীক্ষিত।",
      },
      {
        leadBn: "বার্ষিক আর্থিক স্বচ্ছতা:",
        bodyBn:
          "প্রতি অর্থবছরের অডিটকৃত হিসাব বিবরণী ও ফান্ড ব্যবহারের প্রতিবেদন অনলাইনে দাতাদের জন্য উন্মুক্ত রাখা হয়।",
      },
      {
        leadBn: "সদকায়ে জারিয়া ও সদকা দান:",
        bodyBn:
          "মসজিদ বা ভবন নির্মাণ তহবিল কেবল সাধারণ সদকা, মান্নত ও ওয়াকফ নীতিমালার অধীনে ব্যয় করা হয়।",
      },
    ],
  },
  {
    icon: CreditCard,
    titleBn: "৩. নিরাপদ পেমেন্ট ও রিফান্ড নীতিমালা",
    titleEn: "Secure Payment & Refund Policy",
    points: [
      {
        leadBn: "জিরো কার্ড ডেটা স্টোরেজ:",
        bodyBn:
          "পেমেন্ট গেটওয়ে (SSLCommerz, বিকাশ, নগদ, রকেট) দ্বারা সুরক্ষিত; কোনো কার্ড নম্বর, পিন বা সিভিভি আমাদের সার্ভারে সংরক্ষিত হয় না।",
      },
      {
        leadBn: "সাইনড ওয়েবহুক ভেরিফিকেশন:",
        bodyBn:
          "প্রতিটি ডিজিটাল অনুদান HMAC-SHA256 সিকিউরিটি সিগনেচার ও পরিমাণ যাচাইয়ের মাধ্যমে স্বয়ংক্রিয়ভাবে নিশ্চিত করা হয়।",
      },
      {
        leadBn: "তাৎক্ষণিক ডিজিটাল রসিদ ও SMS:",
        bodyBn:
          "অনুদান সফল হওয়ার সাথে সাথেই QR যাচাইকৃত ডিজিটাল রসিদ (JM-DON-...) ও মাস্ককৃত SMS কনফার্মেশন প্রেরণ করা হয়।",
      },
      {
        leadBn: "ভুল পেমেন্ট ও রিফান্ড প্রক্রিয়া:",
        bodyBn:
          "ভুলবশত বা অনিচ্ছাকৃত অতিরিক্ত অনুদানের ক্ষেত্রে ৭ কার্যদিবসের মধ্যে প্রমাণসহ হিসাব বিভাগে আবেদন সাপেক্ষে রিফান্ড পর্যালোচনা করা হয়।",
      },
      {
        leadBn: "এনক্রিপ্টেড ট্রানজেকশন লগ:",
        bodyBn:
          "পেমেন্ট ও দাতার যোগাযোগ তথ্য নিরাপদ HTTPS এনক্রিপশনের মাধ্যমে সুরক্ষিত এবং জনসমক্ষে গোপন রাখা হয়।",
      },
    ],
  },
] as const;

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-[#F8F7F2]">
      <PageBanner
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Privacy Policy" },
        ]}
        titleEn="Privacy Policy, Minor Protection & Shariah Terms"
        subtitleBn="গোপনীয়তা নীতিমালা, অপ্রাপ্তবয়স্ক শিক্ষার্থী সুরক্ষা ও শরয়ি অনুদান শর্তাবলি"
        actions={
          <div className="inline-flex items-center gap-2 rounded-full border border-[#C59B38]/65 bg-[#073323]/70 px-4 py-1.5 text-xs font-medium text-[#FDF8E8]">
            <Calendar className="h-3.5 w-3.5 text-[#C59B38]" aria-hidden="true" />
            <span>
              সর্বশেষ হালনাগাদ: ১৪৪৮ হিজরি / ২০২৬ •{" "}
              <span className="font-ui">Last Updated: Dec 2026</span>
            </span>
          </div>
        }
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-14 lg:px-8">
        {/* 3-Column Structured Compliance Grid */}
        <section
          aria-label="Institutional Compliance Policies"
          className="grid grid-cols-1 gap-6 lg:grid-cols-3"
        >
          {POLICY_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article
                key={pillar.titleEn}
                className="flex flex-col rounded-xl border border-[#E5E7EB] border-t-4 border-t-[#C59B38] bg-white p-6 shadow-sm"
              >
                <div className="flex items-start gap-3 border-b border-[#E5E7EB] pb-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0B4631] text-[#FDF8E8] shadow-xs">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-[#1F2937]">
                      {pillar.titleBn}
                    </h2>
                    <p className="font-ui text-xs font-semibold text-[#8A691B]">
                      {pillar.titleEn}
                    </p>
                  </div>
                </div>

                <ul className="mt-4 space-y-3 text-xs sm:text-[13px] leading-relaxed text-[#4B5563]">
                  {pillar.points.map((pt) => (
                    <li key={pt.leadBn} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#0B4631]"
                        aria-hidden="true"
                      />
                      <span>
                        <strong className="text-[#1F2937]">{pt.leadBn}</strong>{" "}
                        {pt.bodyBn}
                      </span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </section>

        {/* Bottom Official Compliance Contact Strip */}
        <section
          aria-label="Compliance Cell Contact"
          className="mt-8 rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-sm"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF4EF] text-[#0B4631]">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="text-xs sm:text-sm font-medium text-[#1F2937]">
                গোপনীয়তা, অপ্রাপ্তবয়স্ক সুরক্ষা বা শরয়ি অনুদান সংক্রান্ত যেকোনো জিজ্ঞাসায় আমাদের কমপ্লায়েন্স সেলে যোগাযোগ করুন:
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4 shrink-0">
              <a
                href="mailto:compliance@jamiamadrasa.edu.bd"
                className="inline-flex min-h-[44px] items-center gap-1.5 font-ui text-xs sm:text-sm font-semibold text-[#0B4631] hover:underline"
              >
                <Mail className="h-4 w-4 text-[#C59B38]" aria-hidden="true" />
                <span>compliance@jamiamadrasa.edu.bd</span>
              </a>

              <a
                href="tel:+8801712345678"
                className="inline-flex min-h-[44px] items-center gap-1.5 font-ui text-xs sm:text-sm font-semibold text-[#1F2937] hover:text-[#0B4631]"
              >
                <Phone className="h-4 w-4 text-[#C59B38]" aria-hidden="true" />
                <span>+880 1712-345678</span>
              </a>

              <Link
                href="/contact"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#FDF8E8] border border-[#C59B38]/40 px-4 py-2 text-xs sm:text-sm font-bold text-[#8A691B] hover:bg-[#C59B38] hover:text-white transition-colors"
              >
                <span>যোগাযোগ করুন (Contact Us)</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
