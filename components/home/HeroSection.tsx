import Link from "next/link";
import { ArrowRight, Heart } from "lucide-react";
import {
  IslamicGeometricOverlay,
  MosqueArchSilhouette,
} from "@/components/brand/IslamicPattern";

export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden bg-gradient-to-br from-[#073323] via-[#0B4631] to-[#073323] text-white"
    >
      {/* Subtle 8-point Islamic geometric SVG pattern overlay */}
      <IslamicGeometricOverlay className="text-white" />

      {/* Symmetric calm mosque arch & dome silhouettes */}
      <MosqueArchSilhouette
        side="left"
        className="absolute -left-20 sm:-left-10 lg:left-4 bottom-0 h-[200px] sm:h-[260px] lg:h-[290px] w-auto text-[#041f15] opacity-35 sm:opacity-80"
      />
      <MosqueArchSilhouette
        side="right"
        className="absolute -right-20 sm:-right-10 lg:right-4 bottom-0 h-[200px] sm:h-[260px] lg:h-[290px] w-auto text-[#041f15] opacity-35 sm:opacity-80"
      />

      <div className="relative z-10 mx-auto max-w-5xl px-4 pt-10 pb-11 sm:px-6 sm:pt-14 sm:pb-14 lg:px-8 lg:pt-16 lg:pb-16 text-center">
        {/* Top Institutional Pill Badge */}
        <div className="inline-flex items-center rounded-full border border-[#C59B38]/60 bg-[#073323]/65 px-4 py-1 text-xs font-medium text-[#FDF8E8] shadow-xs">
          জামিয়া মাদ্রাসা • ঐতিহ্যবাহী কওমি শিক্ষাপ্রতিষ্ঠান
        </div>

        {/* Main Serif Headline */}
        <h1
          id="hero-heading"
          className="mt-4 font-serif text-[30px] sm:text-4xl lg:text-[46px] font-semibold tracking-tight text-white leading-[1.18]"
        >
          Excellence in Traditional Islamic Education
        </h1>

        {/* Bangla Subtitle */}
        <p className="mt-2.5 text-lg sm:text-xl lg:text-[22px] font-medium text-[#F5E0A3]">
          ঐতিহ্যবাহী দ্বীনি শিক্ষার শ্রেষ্ঠত্ব ও প্রসার
        </p>

        {/* Short Institutional Intro Copy */}
        <p className="mx-auto mt-3 max-w-2xl text-sm sm:text-[15px] leading-relaxed text-white/90">
          দারুল উলুম দেওবন্দের আদলে প্রতিষ্ঠিত ও ঐতিহ্যবাহী দ্বীনি শিক্ষাপ্রতিষ্ঠান
          জামিয়া মাদ্রাসা। ইলম, আমল ও দাওয়াতের নির্ভরযোগ্য কেন্দ্র।
        </p>

        {/* Dual Primary CTA Buttons */}
        <div className="mt-6 sm:mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4">
          <Link
            href="/admission"
            className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg sm:rounded-full bg-[#C59B38] hover:bg-[#B0882C] px-6 py-3 font-ui text-sm font-semibold text-[#073323] shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDF8E8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#073323]"
          >
            <span>Apply for Admission</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="sm:hidden font-sans font-semibold">(ভর্তি আবেদন)</span>
          </Link>

          <Link
            href="/donation"
            className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg sm:rounded-full border border-[#C59B38]/80 bg-[#073323]/60 hover:bg-[#073323]/90 px-6 py-3 font-ui text-sm font-semibold text-[#FDF8E8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38] focus-visible:ring-offset-2 focus-visible:ring-offset-[#073323]"
          >
            <Heart className="h-4 w-4 shrink-0 text-[#C59B38]" aria-hidden="true" />
            <span>Donate to Lillah Fund</span>
            <span className="sm:hidden font-sans font-medium">(লিল্লাহ ফান্ডে দান)</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
