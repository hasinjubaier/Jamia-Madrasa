import React from "react";

interface MadrasaLogoProps {
  variant?: "light" | "dark";
  compact?: boolean;
}

export function MadrasaLogo({ variant = "light", compact = false }: MadrasaLogoProps) {
  const isDark = variant === "dark";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* Custom Crescent & Open Kitab Emblem SVG */}
      <svg
        width={compact ? 38 : 44}
        height={compact ? 38 : 44}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Subtle Mihrab Dome Backdrop */}
        <path
          d="M32 6C22 14 14 21 14 33V48H50V33C50 21 42 14 32 6Z"
          fill={isDark ? "rgba(255,255,255,0.08)" : "#EAF4EF"}
          stroke="#C59B38"
          strokeWidth="1.5"
        />
        {/* Crescent Moon */}
        <path
          d="M34.8 14.5C31.2 14.5 28.3 17.4 28.3 21C28.3 24.6 31.2 27.5 34.8 27.5C36.3 27.5 37.7 27 38.8 26.1C37.1 26.6 35.2 25.9 34 24.4C32.4 22.4 32.4 19.6 34 17.6C35.2 16.1 37.1 15.4 38.8 15.9C37.7 15 36.3 14.5 34.8 14.5Z"
          fill="#C59B38"
        />
        {/* Star */}
        <path
          d="M38.5 18.8L39.2 20.4L41 20.6L39.6 21.8L40 23.6L38.5 22.6L37 23.6L37.4 21.8L36 20.6L37.8 20.4L38.5 18.8Z"
          fill="#C59B38"
        />
        {/* Open Book Left & Right Pages */}
        <path
          d="M11 33C17.5 31.5 25.5 33.2 32 37.5V51.5C25.5 47.6 17.5 46.2 11 47.5V33Z"
          fill={isDark ? "#F8F7F2" : "#FFFFFF"}
          stroke={isDark ? "#C59B38" : "#0B4631"}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M53 33C46.5 31.5 38.5 33.2 32 37.5V51.5C38.5 47.6 46.5 46.2 53 47.5V33Z"
          fill={isDark ? "#F8F7F2" : "#FFFFFF"}
          stroke={isDark ? "#C59B38" : "#0B4631"}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Book Page Lines */}
        <path
          d="M16 38C20.5 37.4 24.8 38.4 28.2 40.3M16 42.5C20.5 41.9 24.8 42.9 28.2 44.8M48 38C43.5 37.4 39.2 38.4 35.8 40.3M48 42.5C43.5 41.9 39.2 42.9 35.8 44.8"
          stroke="#C59B38"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* Rehal / Book Stand Base */}
        <path
          d="M20 55.5L32 51.5L44 55.5"
          stroke={isDark ? "#C59B38" : "#0B4631"}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* Brand Wordmark */}
      <div className="flex flex-col leading-none">
        <span
          className={`text-lg sm:text-[19px] font-bold tracking-tight ${
            isDark ? "text-white" : "text-[#0B4631]"
          }`}
        >
          জামিয়া মাদ্রাসা
        </span>
        <span
          className={`mt-0.5 font-ui text-[10px] sm:text-[11px] font-bold tracking-[0.14em] uppercase ${
            isDark ? "text-[#C59B38]" : "text-[#073323]"
          }`}
        >
          JAMIA MADRASA
        </span>
        {!compact && (
          <span
            className={`mt-0.5 text-[10px] font-medium ${
              isDark ? "text-white/75" : "text-[#4B5563]"
            }`}
          >
            {isDark
              ? "ঐতিহ্যবাহী কওমি শিক্ষাপ্রতিষ্ঠান — বাংলাদেশ"
              : "ঐতিহ্যবাহী দ্বীনি শিক্ষাপ্রতিষ্ঠান • বাংলাদেশ"}
          </span>
        )}
      </div>
    </div>
  );
}
