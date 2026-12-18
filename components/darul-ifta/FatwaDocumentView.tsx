import React from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { BookOpen, CheckCircle2, HelpCircle, ShieldCheck } from "lucide-react";
import { MadrasaLogo } from "@/components/brand/MadrasaLogo";
import type { SerializedFatwaDetailDto } from "@/lib/darul-ifta/serializer";

function CornerOrnament({ className = "" }: { className?: string }) {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`text-[#C59B38] ${className}`}
    >
      <path d="M2 2H26V6H6V26H2V2Z" fill="currentColor" fillOpacity="0.24" />
      <path
        d="M2 2H18M2 2V18M8 8L14 14"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function ScannableFatwaQr({ value }: { value: string }) {
  const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
  const size = qr.modules.size;
  const cells: React.ReactNode[] = [];

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (qr.modules.get(row, col)) {
        cells.push(
          <rect
            key={`${row}-${col}`}
            x={col}
            y={row}
            width={1}
            height={1}
            fill="#0B4631"
          />
        );
      }
    }
  }

  return (
    <svg
      viewBox={`-2 -2 ${size + 4} ${size + 4}`}
      role="img"
      aria-label={`QR verification code for ${value}`}
      className="h-20 w-20 shrink-0 rounded-md border border-[#E5E7EB] bg-white p-1"
    >
      <rect x={-2} y={-2} width={size + 4} height={size + 4} fill="#FFFFFF" />
      {cells}
    </svg>
  );
}

function ChiefMuftiSeal() {
  return (
    <svg
      viewBox="0 0 132 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Official Seal of Chief Mufti, Darul Ifta, Jamia Madrasa"
      className="h-20 w-28 sm:h-24 sm:w-32 shrink-0"
    >
      <circle
        cx="54"
        cy="44"
        r="36"
        stroke="#1E3A8A"
        strokeOpacity="0.72"
        strokeWidth="1.6"
        strokeDasharray="3 2"
      />
      <circle
        cx="54"
        cy="44"
        r="29"
        stroke="#0B4631"
        strokeOpacity="0.78"
        strokeWidth="1.1"
      />
      <text
        x="54"
        y="35"
        textAnchor="middle"
        fill="#0B4631"
        fontSize="7"
        fontWeight="700"
      >
        প্রধান মুফতি
      </text>
      <text
        x="54"
        y="46"
        textAnchor="middle"
        fill="#1E3A8A"
        fontSize="6.5"
        fontWeight="700"
      >
        DARUL IFTA SEAL
      </text>
      <text
        x="54"
        y="57"
        textAnchor="middle"
        fill="#0B4631"
        fontSize="6"
        fontWeight="600"
      >
        জামিয়া মাদ্রাসা • ১৪৪৮
      </text>
      <path
        d="M54 50C66 36 74 48 86 42C94 38 104 45 116 40"
        stroke="#1E3A8A"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function FatwaDocumentView({
  fatwa,
  verifyUrl,
}: {
  fatwa: SerializedFatwaDetailDto;
  verifyUrl: string;
}) {
  return (
    <article
      aria-label={`Official Verified Fatwa ${fatwa.fatwaNumber}`}
      className="rounded-xl bg-white p-2 sm:p-3 shadow-md print:shadow-none print:p-0"
    >
      {/* Double Emerald & Gold Border */}
      <div className="relative border-2 border-[#0B4631] p-1.5 sm:p-2">
        <div className="relative border border-[#C59B38] bg-white px-4 py-6 sm:px-8 sm:py-8">
          <CornerOrnament className="absolute left-1 top-1" />
          <CornerOrnament className="absolute right-1 top-1 rotate-90" />
          <CornerOrnament className="absolute right-1 bottom-1 rotate-180" />
          <CornerOrnament className="absolute left-1 bottom-1 -rotate-90" />

          {/* Official Darul Ifta Header */}
          <header className="border-b border-[#E5E7EB] pb-5 text-center">
            <div className="flex justify-center">
              <MadrasaLogo variant="light" />
            </div>

            <p
              dir="rtl"
              lang="ar"
              className="font-arabic mt-3 text-xl sm:text-2xl font-bold text-[#0B4631]"
            >
              دار الإفتاء — جامعة مدرسة
            </p>
            <h2 className="mt-1 text-base sm:text-lg font-bold text-[#1F2937]">
              দারুল ইফতা ও ফতোয়া বিভাগ • জামিয়া মাদ্রাসা
            </h2>
            <p className="mt-0.5 text-xs text-[#4B5563]">
              ঐতিহ্যবাহী দ্বীনি শিক্ষাপ্রতিষ্ঠান • হাটহাজারী, চট্টগ্রাম, বাংলাদেশ
            </p>

            {/* Metadata Pills Row */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="inline-flex items-center rounded-full bg-[#0B4631] px-3.5 py-1 font-bold text-white">
                ফতোয়া নং: <span className="font-ui ml-1">{fatwa.fatwaNumber}</span>
              </span>
              <span className="inline-flex items-center rounded-full border border-[#C59B38]/45 bg-[#FDF8E8] px-3.5 py-1 font-semibold text-[#8A691B]">
                বিষয়: {fatwa.category} ({fatwa.categoryEn})
              </span>
              <span className="text-xs font-medium text-[#4B5563]">
                তারিখ: {fatwa.hijriDateLabel} •{" "}
                <span className="font-ui">{fatwa.gregorianDateEn}</span>
              </span>
            </div>
          </header>

          {/* Soft Emerald Question Card */}
          <section className="mt-5 rounded-xl border border-[#0B4631]/20 bg-[#EAF4EF]/65 p-4 sm:p-5">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#0B4631]">
              <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                প্রশ্ন / <span className="font-ui">Question</span>
              </span>
            </div>
            <h3 className="mt-2 text-sm sm:text-base font-bold text-[#1F2937]">
              {fatwa.questionTitleBn}
            </h3>
            <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#1F2937] whitespace-pre-line">
              {fatwa.questionBodyBn}
            </p>
          </section>

          {/* Shariah Ruling Answer Section */}
          <section className="mt-5 px-1">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#0B4631]">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                উত্তর / <span className="font-ui">Shariah Ruling</span>
              </span>
            </div>
            <div className="mt-2.5 text-xs sm:text-[15px] leading-relaxed text-[#1F2937] whitespace-pre-line">
              {fatwa.answerBodyBn}
            </div>
          </section>

          {/* Warm Gold-Bordered Arabic RTL Reference Box */}
          {fatwa.arabicHawalaRtl && (
            <section
              aria-label="Arabic Kitab Hawala References"
              className="mt-6 rounded-xl border border-[#C59B38]/55 bg-[#FDF8E8] p-4 sm:p-5"
            >
              <div className="mb-2.5 flex items-center gap-2 text-xs sm:text-sm font-bold text-[#8A691B]">
                <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  কিতাবের হাওয়ালা ও শরয়ী প্রমাণ •{" "}
                  <span className="font-ui">Arabic References (Kitab Hawala)</span>
                </span>
              </div>
              <p
                dir="rtl"
                lang="ar"
                className="font-arabic text-right text-base sm:text-lg leading-[2] text-[#1F2937]"
              >
                {fatwa.arabicHawalaRtl}
              </p>
            </section>
          )}

          {/* Bottom Authentication Strip (QR + Chief Mufti Signature & Seal) */}
          <footer className="mt-6 flex flex-col gap-5 rounded-xl border border-[#E5E7EB] bg-[#F8F7F2] px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
            <Link
              href={`/darul-ifta/verify/${encodeURIComponent(fatwa.fatwaNumber)}`}
              className="group flex min-h-[44px] items-center gap-3.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
            >
              <ScannableFatwaQr value={verifyUrl} />
              <div>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#0B4631]/20 bg-[#EAF4EF] px-2.5 py-0.5 text-[11px] font-bold text-[#0B4631]">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  <span>QR যাচাইকৃত • Scan to Verify</span>
                </span>
                <p className="mt-1.5 font-ui text-xs font-bold text-[#1F2937] group-hover:text-[#0B4631] group-hover:underline">
                  {fatwa.verificationCode}
                </p>
              </div>
            </Link>

            <div className="flex items-center justify-between sm:justify-end gap-3">
              <div className="text-left sm:text-right">
                <p className="text-xs sm:text-sm font-bold text-[#1F2937]">
                  {fatwa.approvedByNameBn}
                </p>
                <p className="mt-0.5 text-[11px] text-[#4B5563]">
                  {fatwa.approvedByTitleBn}
                </p>
                <p className="font-ui text-[10px] text-[#4B5563]">
                  {fatwa.approvedByTitleEn}
                </p>
              </div>
              <ChiefMuftiSeal />
            </div>
          </footer>
        </div>
      </div>
    </article>
  );
}
