import type { Metadata } from "next";
import { Building2, Clock, GraduationCap, HeartHandshake, Phone } from "lucide-react";
import { PageBanner } from "@/components/layout/PageBanner";
import { CampusMapCard } from "@/components/contact/CampusMapCard";
import { ContactInquiryForm } from "@/components/contact/ContactInquiryForm";

export const dynamic = "force-static";

const CONTACT_TITLE =
  "যোগাযোগ ও মাদ্রাসার অবস্থান | Contact Us — জামিয়া মাদ্রাসা";
const CONTACT_DESC =
  "জামিয়া মাদ্রাসার বিভাগীয় হেল্পলাইন (ভর্তি অফিস, লিল্লাহ ও হিসাব বিভাগ, আবাসিক বোর্ডিং অফিস), অফিস সময়সূচি, ক্যাম্পাস ঠিকানা এবং সরাসরি অনলাইন যোগাযোগ ফর্ম।";

export const metadata: Metadata = {
  title: {
    absolute: CONTACT_TITLE,
  },
  description: CONTACT_DESC,
  openGraph: {
    title: CONTACT_TITLE,
    description: CONTACT_DESC,
    type: "website",
    locale: "bn_BD",
    siteName: "জামিয়া মাদ্রাসা | Jamia Madrasa",
  },
};

const HELPLINE_CARDS = [
  {
    icon: GraduationCap,
    titleBn: "ভর্তি অফিস",
    titleEn: "Admission Office",
    primaryText: "+880 1712-345678",
    href: "tel:+8801712345678",
    subtitleBn: "ভর্তি সংক্রান্ত যেকোনো তথ্য ও হেল্পলাইন",
  },
  {
    icon: HeartHandshake,
    titleBn: "লিল্লাহ ও হিসাব বিভাগ",
    titleEn: "Lillah & Accounts",
    primaryText: "+880 1712-345679",
    href: "tel:+8801712345679",
    subtitleBn: "দান, যাকাত ও রসিদ সংক্রান্ত অনুসন্ধান",
  },
  {
    icon: Building2,
    titleBn: "আবাসিক বোর্ডিং অফিস",
    titleEn: "Boarding Office",
    primaryText: "+880 1712-345680",
    href: "tel:+8801712345680",
    subtitleBn: "আবাসন ও বোর্ডিং ছাত্র কল্যাণ সেল",
  },
  {
    icon: Clock,
    titleBn: "অফিস সময়সূচি",
    titleEn: "Office Hours",
    primaryText: "শনি–বৃহস্পতি: সকাল ৮:০০ – বিকাল ৫:০০",
    href: null,
    subtitleBn: "Sat–Thu: 8:00 AM – 5:00 PM | শুক্রবার বন্ধ",
  },
] as const;

export default function ContactPage() {
  return (
    <div className="bg-[#F8F7F2]">
      <PageBanner
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Contact" },
        ]}
        titleEn="Contact Us & Campus Location"
        subtitleBn="যোগাযোগ, বিভাগীয় হেল্পলাইন ও মাদ্রাসার অবস্থান"
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-12 lg:px-8">
        {/* Top 4-Column Departmental Helpline Strip */}
        <section
          aria-label="Departmental Helpline Contacts"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {HELPLINE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.titleEn}
                className="flex items-start gap-3.5 rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FDF8E8] border border-[#C59B38]/30 text-[#8A691B]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-xs sm:text-sm font-bold text-[#1F2937]">
                    {card.titleBn}{" "}
                    <span className="font-ui font-semibold text-[#4B5563]">
                      ({card.titleEn})
                    </span>
                  </h2>

                  {card.href ? (
                    <a
                      href={card.href}
                      className="mt-1 inline-flex items-center gap-1 font-ui text-sm font-bold text-[#0B4631] hover:underline"
                    >
                      <Phone className="h-3.5 w-3.5 text-[#C59B38]" aria-hidden="true" />
                      <span>{card.primaryText}</span>
                    </a>
                  ) : (
                    <p className="mt-1 text-xs font-bold text-[#0B4631]">
                      {card.primaryText}
                    </p>
                  )}

                  <p className="mt-1 text-[11px] sm:text-xs text-[#4B5563]">
                    {card.subtitleBn}
                  </p>
                </div>
              </div>
            );
          })}
        </section>

        {/* Bottom 50/50 Split: Campus Location & Direct Inquiry */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-stretch">
          <CampusMapCard />
          <ContactInquiryForm />
        </div>
      </div>
    </div>
  );
}
