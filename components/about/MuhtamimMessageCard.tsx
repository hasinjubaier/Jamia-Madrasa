import React from "react";
import { MUHTAMIM_MESSAGE } from "@/lib/data/about-content";

function ScholarEmblemAvatar() {
  return (
    <svg
      width="116"
      height="116"
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-24 w-24 sm:h-28 sm:w-28"
    >
      {/* Outer Gold Ring */}
      <circle
        cx="60"
        cy="60"
        r="56"
        fill="#FDF8E8"
        stroke="#C59B38"
        strokeWidth="2.5"
      />
      {/* Inner Emerald Ring */}
      <circle
        cx="60"
        cy="60"
        r="49"
        fill="#EAF4EF"
        stroke="#0B4631"
        strokeWidth="1.5"
        strokeDasharray="3 3"
      />
      {/* Subtle Mihrab Dome Backdrop */}
      <path
        d="M60 16C43 27 31 39 31 61V95H89V61C89 39 77 27 60 16Z"
        fill="#FFFFFF"
        stroke="#C59B38"
        strokeWidth="1.2"
      />
      {/* Minimalist Dignified Scholar Silhouette (Turban / Imamah & Jubbah) */}
      {/* Shoulders / Jubbah */}
      <path
        d="M36 93C37.5 78.5 47 71 60 71C73 71 82.5 78.5 84 93H36Z"
        fill="#0B4631"
      />
      <path
        d="M52 71L60 85L68 71"
        stroke="#C59B38"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Head / Beard Silhouette */}
      <circle cx="60" cy="52" r="11" fill="#073323" />
      <path
        d="M49 54C49 63 54 69 60 69C66 69 71 63 71 54H49Z"
        fill="#073323"
      />
      {/* Imamah / Turban Crown */}
      <path
        d="M46 47C46 37.5 52.3 31 60 31C67.7 31 74 37.5 74 47C70.5 44.5 65.5 43.5 60 43.5C54.5 43.5 49.5 44.5 46 47Z"
        fill="#FFFFFF"
        stroke="#0B4631"
        strokeWidth="2"
      />
      <path
        d="M48 41.5C52 39 56 38 60 38C64 38 68 39 72 41.5"
        stroke="#C59B38"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Bottom Emerald Ribbon */}
      <path
        d="M28 91C36 99 47.5 104 60 104C72.5 104 84 99 92 91"
        stroke="#0B4631"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MuhtamimMessageCard() {
  return (
    <section
      aria-labelledby="muhtamim-message-heading"
      className="relative z-10 -mt-12 md:-mt-16 mx-auto max-w-4xl px-4 sm:px-6"
    >
      <div className="rounded-2xl border border-[#E5E7EB] border-t-4 border-t-[#C59B38] bg-[#FFFFFF] p-6 sm:p-8 shadow-md">
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-8">
          {/* Left: Scholar Emblem Avatar */}
          <div className="shrink-0 flex flex-col items-center text-center">
            <ScholarEmblemAvatar />
            <span className="mt-2.5 inline-flex items-center rounded-full bg-[#FDF8E8] border border-[#C59B38]/35 px-3 py-0.5 text-xs font-semibold text-[#8A691B]">
              {MUHTAMIM_MESSAGE.emblemCaption}
            </span>
          </div>

          {/* Right: Bilingual Quote & Attribution */}
          <div className="flex-1 text-center md:text-left">
            <h2
              id="muhtamim-message-heading"
              className="text-xl sm:text-2xl font-bold text-[#1F2937]"
            >
              {MUHTAMIM_MESSAGE.heading}
            </h2>

            <blockquote className="mt-3 space-y-2">
              <p className="text-base sm:text-[17px] font-medium leading-relaxed text-[#1F2937]">
                {MUHTAMIM_MESSAGE.quoteBn}
              </p>
              <p className="font-ui text-sm leading-relaxed text-[#4B5563] italic">
                {MUHTAMIM_MESSAGE.quoteEn}
              </p>
            </blockquote>

            <div className="mt-4 border-t border-[#E5E7EB] pt-3.5">
              <p className="text-sm sm:text-[15px] font-bold text-[#0B4631]">
                {MUHTAMIM_MESSAGE.scholarNameBn}{" "}
                <span className="font-ui font-semibold text-[#4B5563]">
                  | {MUHTAMIM_MESSAGE.scholarNameEn}
                </span>
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#4B5563]">
                {MUHTAMIM_MESSAGE.designationLabel}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
