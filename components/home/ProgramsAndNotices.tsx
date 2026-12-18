import Link from "next/link";
import { ArrowRight, BookOpen, Library, Megaphone } from "lucide-react";
import {
  IslamicGeometricOverlay,
  OrnamentalDivider,
} from "@/components/brand/IslamicPattern";

export interface HomeNoticeItem {
  id: string;
  titleBn: string;
  isPinned: boolean;
}

interface ProgramsAndNoticesProps {
  nooraniHifzDescription: string;
  kitabDawraDescription: string;
  notices: HomeNoticeItem[];
}

export function ProgramsAndNotices({
  nooraniHifzDescription,
  kitabDawraDescription,
  notices,
}: ProgramsAndNoticesProps) {
  return (
    <section
      aria-labelledby="programs-heading"
      className="bg-[#F8F7F2] py-12 sm:py-14 md:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Centered Section Header */}
        <div className="text-center">
          <h2
            id="programs-heading"
            className="text-2xl sm:text-3xl font-bold text-[#1F2937]"
          >
            আমাদের মূল কার্যক্রম ও বিভাগসমূহ
          </h2>
          <p className="mt-1 font-ui text-sm font-medium text-[#4B5563]">
            Key Programs &amp; Departments
          </p>
          <OrnamentalDivider className="mt-3.5" />
        </div>

        {/* 3-Card Responsive Grid */}
        <div className="mt-8 md:mt-10 grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
          {/* Card 1: Noorani & Hifz */}
          <article className="relative overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-4 -top-4 h-28 w-28 text-[#C59B38]"
            >
              <IslamicGeometricOverlay className="opacity-[0.10]" />
            </div>

            <div className="relative z-10">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF8E8] border border-[#C59B38]/30 text-[#0B4631]">
                    <BookOpen className="h-5 w-5 text-[#C59B38]" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-ui text-lg font-bold text-[#1F2937] leading-snug">
                      Noorani &amp; Hifz
                    </h3>
                    <p className="text-sm font-medium text-[#4B5563]">
                      নূরানী ও হিফজ বিভাগ
                    </p>
                  </div>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#4B5563]">
                {nooraniHifzDescription}
              </p>

              <div className="mt-4">
                <span className="inline-flex items-center rounded-full bg-[#FDF8E8] border border-[#C59B38]/35 px-3 py-0.5 text-xs font-semibold text-[#8A691B]">
                  ভর্তি চলছে
                </span>
              </div>
            </div>

            <div className="relative z-10 mt-5 border-t border-[#E5E7EB] pt-2.5">
              <Link
                href="/departments#hifz"
                className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#0B4631] hover:text-[#073323] transition-colors rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
              >
                <span>বিস্তারিত দেখুন</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* Card 2: Kitabkhana & Dawra */}
          <article className="relative overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-4 -top-4 h-28 w-28 text-[#C59B38]"
            >
              <IslamicGeometricOverlay className="opacity-[0.10]" />
            </div>

            <div className="relative z-10">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF8E8] border border-[#C59B38]/30 text-[#0B4631]">
                  <Library className="h-5 w-5 text-[#C59B38]" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-ui text-lg font-bold text-[#1F2937] leading-snug">
                    Kitabkhana &amp; Dawra
                  </h3>
                  <p className="text-sm font-medium text-[#4B5563]">
                    কিতাবখানা ও দাওরায়ে হাদিস
                  </p>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#4B5563]">
                {kitabDawraDescription}
              </p>

              <div className="mt-4">
                <span className="inline-flex items-center rounded-full bg-[#FDF8E8] border border-[#C59B38]/35 px-3 py-0.5 text-xs font-semibold text-[#8A691B]">
                  উচ্চতর শিক্ষা
                </span>
              </div>
            </div>

            <div className="relative z-10 mt-5 border-t border-[#E5E7EB] pt-2.5">
              <Link
                href="/departments#kitabkhana"
                className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#0B4631] hover:text-[#073323] transition-colors rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
              >
                <span>বিস্তারিত দেখুন</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* Card 3: Notice Board (Live Neon Data) */}
          <article className="relative overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-4 -top-4 h-28 w-28 text-[#C59B38]"
            >
              <IslamicGeometricOverlay className="opacity-[0.10]" />
            </div>

            <div className="relative z-10">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF8E8] border border-[#C59B38]/30 text-[#0B4631]">
                    <Megaphone className="h-5 w-5 text-[#C59B38]" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-ui text-lg font-bold text-[#1F2937] leading-snug">
                      Notice Board
                    </h3>
                    <p className="text-sm font-medium text-[#4B5563]">
                      নোটিশ বোর্ড
                    </p>
                  </div>
                </div>
              </div>

              <ul className="mt-4 space-y-2.5 text-sm text-[#4B5563]">
                {notices.map((notice, idx) => (
                  <li key={notice.id} className="flex items-start gap-2 leading-snug">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0B4631]"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[#1F2937]">
                        {notice.titleBn}
                      </span>
                      {(notice.isPinned || idx === 0) && (
                        <span className="ml-1.5 inline-flex items-center rounded bg-[#FDF8E8] border border-[#C59B38]/35 px-1.5 py-0.5 font-ui text-[10px] font-bold uppercase tracking-wide text-[#8A691B] align-middle">
                          NEW
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative z-10 mt-5 border-t border-[#E5E7EB] pt-2.5">
              <Link
                href="/notices"
                className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#0B4631] hover:text-[#073323] transition-colors rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
              >
                <span>সকল নোটিশ দেখুন</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
