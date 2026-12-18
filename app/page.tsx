import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  HeartHandshake,
  Megaphone,
  MoonStar,
  ShieldCheck,
} from "lucide-react";
import { PageBanner } from "@/components/layout/PageBanner";
import {
  IslamicGeometricOverlay,
  OrnamentalDivider,
} from "@/components/brand/IslamicPattern";

const HERO_STATS = [
  { value: "৩,৫০০+", label: "ছাত্র" },
  { value: "৮৫+", label: "অভিজ্ঞ উস্তাদ" },
  { value: "১২+", label: "শিক্ষা বিভাগ" },
  { value: "১০০%", label: "লিল্লাহ বোর্ডিং সুবিধা" },
];

const FEATURED_PROGRAMS = [
  {
    icon: MoonStar,
    titleEn: "Noorani & Hifz",
    titleBn: "নূরানী ও হিফজ বিভাগ",
    descriptionBn:
      "কুরআনুল কারীমের সহীহ তিলাওয়াত, তাজবীদ শিক্ষা ও সম্পূর্ণ হিফজুল কুরআন বিভাগ।",
    badge: "ভর্তি চলছে",
    badgeTone: "gold" as const,
    href: "/departments",
    ctaLabel: "বিস্তারিত দেখুন",
  },
  {
    icon: BookOpen,
    titleEn: "Kitabkhana & Dawra",
    titleBn: "কিতাবখানা ও দাওরায়ে হাদীস",
    descriptionBn:
      "তাকমীল জামাত দাওরায়ে হাদীস (মাস্টার্স সমমান) ও উচ্চতর ইফতা-ফিকহ শিক্ষা বিভাগ।",
    badge: "উচ্চতর শিক্ষা",
    badgeTone: "gold" as const,
    href: "/departments",
    ctaLabel: "বিস্তারিত দেখুন",
  },
  {
    icon: Megaphone,
    titleEn: "Notice Board",
    titleBn: "নোটিশ বোর্ড",
    descriptionBn:
      "১৪৪৮ হিজরি নতুন শিক্ষাবর্ষে ভর্তি বিজ্ঞপ্তি, প্রথম সাময়িক পরীক্ষার সময়সূচি ও লিল্লাহ সহায়তা আবেদন।",
    badge: "সর্বশেষ বিজ্ঞপ্তি",
    badgeTone: "emerald" as const,
    href: "/notices",
    ctaLabel: "সকল নোটিশ দেখুন",
  },
];

const DESIGN_TOKEN_SWATCHES = [
  { name: "emerald-primary", hex: "#0B4631", text: "text-white" },
  { name: "emerald-deep", hex: "#073323", text: "text-white" },
  { name: "gold-accent", hex: "#C59B38", text: "text-white" },
  { name: "canvas-cream", hex: "#F8F7F2", text: "text-[#1F2937]" },
  { name: "emerald-tint", hex: "#EAF4EF", text: "text-[#0B4631]" },
  { name: "gold-tint", hex: "#FDF8E8", text: "text-[#073323]" },
];

export default function HomePage() {
  return (
    <div className="bg-[#F8F7F2]">
      {/* Hero Banner using Reusable <PageBanner /> */}
      <PageBanner
        badgeLabel="জামিয়া মাদ্রাসা • ঐতিহ্যবাহী কওমি শিক্ষাপ্রতিষ্ঠান"
        titleEn="Excellence in Traditional Islamic Education"
        subtitleBn="ঐতিহ্যবাহী দ্বীনি শিক্ষার শ্রেষ্ঠত্ব ও প্রসার"
        descriptionBn="দারুল উলূম দেওবন্দের আদর্শ ও ঐতিহ্যবাহী পাঠ্যক্রমে পরিচালিত বাংলাদেশের অন্যতম শীর্ষস্থানীয় কওমি মাদ্রাসা। ইলম, আমল ও তাযকিয়ার নির্ভরযোগ্য দ্বীনি মারকায।"
        actions={
          <>
            <Link
              href="/admission"
              className="inline-flex items-center gap-2 rounded-full bg-[#C59B38] hover:bg-[#B0882C] px-6 py-2.5 font-ui text-xs sm:text-sm font-semibold text-white shadow-sm transition-colors"
            >
              <span>Apply for Admission</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/donate"
              className="inline-flex items-center gap-2 rounded-full border border-[#C59B38]/75 bg-[#073323]/60 hover:bg-[#073323] px-6 py-2.5 font-ui text-xs sm:text-sm font-semibold text-[#FDF8E8] transition-colors"
            >
              <HeartHandshake className="h-4 w-4 text-[#C59B38]" aria-hidden="true" />
              <span>Donate to Lillah Fund</span>
            </Link>
          </>
        }
        stats={HERO_STATS}
      />

      {/* Core Programs & Departments Preview Section */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2937]">
            আমাদের মূল কার্যক্রম ও বিভাগসমূহ
          </h2>
          <p className="mt-1 font-ui text-sm font-medium text-[#4B5563]">
            Key Programs &amp; Departments
          </p>
          <OrnamentalDivider className="mt-3" />
        </div>

        <div className="mt-9 grid grid-cols-1 gap-6 md:grid-cols-3">
          {FEATURED_PROGRAMS.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.titleEn}
                className="relative overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-6 shadow-sm transition-shadow hover:shadow-md flex flex-col justify-between"
              >
                {/* Subtle geometric corner watermark */}
                <div className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 text-[#C59B38] opacity-60">
                  <IslamicGeometricOverlay className="opacity-[0.14]" />
                </div>

                <div className="relative z-10">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF8E8] border border-[#C59B38]/30 text-[#C59B38]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-ui text-lg font-bold text-[#1F2937] leading-snug">
                        {item.titleEn}
                      </h3>
                      <p className="text-sm font-medium text-[#4B5563]">
                        {item.titleBn}
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-[#4B5563]">
                    {item.descriptionBn}
                  </p>

                  <div className="mt-4">
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-0.5 text-xs font-semibold ${
                        item.badgeTone === "gold"
                          ? "bg-[#FDF8E8] text-[#B0882C] border border-[#C59B38]/30"
                          : "bg-[#EAF4EF] text-[#0B4631] border border-[#0B4631]/20"
                      }`}
                    >
                      {item.badge}
                    </span>
                  </div>
                </div>

                <div className="relative z-10 mt-5 border-t border-[#E5E7EB] pt-3.5">
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0B4631] hover:text-[#073323] transition-colors"
                  >
                    <span>{item.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        {/* Phase 0 Architecture & Visual System Lock Preview Card */}
        <div className="mt-10 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF4EF] px-3 py-1 text-xs font-semibold text-[#0B4631]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Phase 0 Shell &amp; Design System Lock</span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[#1F2937]">
                ডিজাইন সিস্টেম ও নিওন সার্ভারলেস আর্কিটেকচার যাচাইকরণ
              </h3>
              <p className="text-sm text-[#4B5563]">
                Bangla (<code className="font-ui text-xs">Hind Siliguri</code>),
                English Headings (<code className="font-ui text-xs">Playfair Display</code>),
                UI/Tabular (<code className="font-ui text-xs">Inter</code>), এবং
                Arabic Kitab Hawala (<code className="font-ui text-xs">Amiri RTL</code>)
                টোকেনসমূহ লক করা হয়েছে।
              </p>
            </div>

            {/* Swatch Tokens */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {DESIGN_TOKEN_SWATCHES.map((swatch) => (
                <div
                  key={swatch.name}
                  className="rounded-lg border border-[#E5E7EB] overflow-hidden text-center"
                >
                  <div
                    style={{ backgroundColor: swatch.hex }}
                    className={`h-10 flex items-center justify-center font-ui text-[10px] font-semibold ${swatch.text}`}
                  >
                    {swatch.hex}
                  </div>
                  <div className="bg-white px-1.5 py-1 font-ui text-[10px] text-[#4B5563] truncate">
                    {swatch.name}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Arabic Hawala RTL Specimen */}
          <div className="mt-6 rounded-lg border border-[#C59B38]/30 bg-[#FDF8E8] p-4">
            <p className="text-xs font-semibold text-[#B0882C] mb-1 font-ui">
              Arabic Kitab Hawala Specimen (.font-arabic • dir=&quot;rtl&quot;)
            </p>
            <p dir="rtl" className="font-arabic text-base sm:text-lg text-[#1F2937]">
              طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ — يُشْتَرَطُ فِي صِحَّةِ أَدَاءِ الزَّكَاةِ التَّمْلِيكُ لِلْفَقِيرِ (الفتاوى الهندية: ١/١٧٠)
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
