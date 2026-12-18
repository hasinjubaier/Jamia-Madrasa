import React from "react";
import { SENIOR_FACULTY_MEMBERS } from "@/lib/data/academic-content";

function UstadLineAvatar() {
  return (
    <svg
      width="56"
      height="56"
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-14 w-14 shrink-0"
    >
      <circle
        cx="32"
        cy="32"
        r="29"
        fill="#F8F7F2"
        stroke="#C59B38"
        strokeWidth="1.6"
      />
      <circle
        cx="32"
        cy="32"
        r="25"
        fill="#EAF4EF"
        stroke="#0B4631"
        strokeOpacity="0.25"
        strokeWidth="1"
      />
      {/* Shoulders */}
      <path
        d="M17 53C18.5 43.5 24.5 39 32 39C39.5 39 45.5 43.5 47 53H17Z"
        fill="#0B4631"
      />
      {/* Head */}
      <circle cx="32" cy="27" r="6.5" fill="#073323" />
      <path
        d="M25.5 28.5C25.5 33.5 28.3 37 32 37C35.7 37 38.5 33.5 38.5 28.5H25.5Z"
        fill="#073323"
      />
      {/* Scholar Turban / Cap */}
      <path
        d="M24.5 24.5C24.5 19.5 27.8 16 32 16C36.2 16 39.5 19.5 39.5 24.5C37.2 23 34.8 22.4 32 22.4C29.2 22.4 26.8 23 24.5 24.5Z"
        fill="#FFFFFF"
        stroke="#0B4631"
        strokeWidth="1.4"
      />
      <path
        d="M26 21C28 19.8 30 19.4 32 19.4C34 19.4 36 19.8 38 21"
        stroke="#C59B38"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SeniorFacultyGrid() {
  return (
    <section
      aria-labelledby="faculty-grid-heading"
      className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 pb-16 md:pt-8 md:pb-20"
    >
      <div className="mb-6 text-center md:text-left">
        <h2
          id="faculty-grid-heading"
          className="text-xl sm:text-2xl font-bold text-[#1F2937]"
        >
          অভিজ্ঞ আসাতিযা ও শিক্ষকবৃন্দ
        </h2>
        <p className="mt-1 font-ui text-sm font-medium text-[#4B5563]">
          Senior Ustads &amp; Faculty
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {SENIOR_FACULTY_MEMBERS.map((faculty) => (
          <article
            key={faculty.nameBn}
            className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-5 shadow-sm hover:shadow-md transition-shadow flex items-start gap-3.5"
          >
            <UstadLineAvatar />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-[15px] font-bold text-[#1F2937] leading-snug">
                {faculty.nameBn}
              </h3>
              <p className="mt-0.5 text-xs font-semibold text-[#0B4631]">
                {faculty.designationBn}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4B5563]">
                {faculty.qualificationBn}
              </p>
              <span className="mt-2 inline-block rounded-full bg-[#FDF8E8] border border-[#C59B38]/30 px-2.5 py-0.5 text-[10px] font-semibold text-[#8A691B]">
                {faculty.departmentBn}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
