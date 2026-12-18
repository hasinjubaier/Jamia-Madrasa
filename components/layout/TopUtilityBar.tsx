"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, LogIn, Mail, Phone } from "lucide-react";
import { getBilingualHijriDate, type BilingualDateInfo } from "@/lib/hijri";

interface TopUtilityBarProps {
  dateInfo: BilingualDateInfo;
}

type LangOption = "bn" | "en" | "ar";

export function TopUtilityBar({ dateInfo }: TopUtilityBarProps) {
  const [activeLang, setActiveLang] = useState<LangOption>("bn");
  const [liveDateInfo, setLiveDateInfo] = useState<BilingualDateInfo>(dateInfo);

  useEffect(() => {
    const id = setTimeout(() => {
      setLiveDateInfo(getBilingualHijriDate(new Date()));
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const dateText =
    activeLang === "ar"
      ? `${liveDateInfo.hijriAr} • ${liveDateInfo.gregorianEn}`
      : liveDateInfo.combinedUtilityLabel;

  return (
    <div className="bg-[#0B4631] text-white border-b border-white/10 print:hidden">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-4 py-2 text-[11px] sm:text-xs sm:px-6 lg:px-8">
        {/* Left: Dynamic Hijri + Gregorian Date */}
        <div
          className="flex items-center gap-1.5 text-white/95 font-medium min-w-0"
          dir={activeLang === "ar" ? "rtl" : "ltr"}
        >
          <Calendar className="h-3.5 w-3.5 shrink-0 text-[#C59B38]" aria-hidden="true" />
          <span className="truncate">{dateText}</span>
        </div>

        {/* Right: Helpline, Email, Language Switcher, Login */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3.5 ml-auto">
          <a
            href="tel:+8801712345678"
            className="hidden md:inline-flex items-center gap-1.5 text-white/90 hover:text-[#FDF8E8] transition-colors font-ui"
          >
            <Phone className="h-3 w-3 text-[#C59B38]" aria-hidden="true" />
            <span>যোগাযোগ: +880 1712-345678</span>
          </a>

          <span className="hidden lg:inline text-white/30" aria-hidden="true">
            •
          </span>

          <a
            href="mailto:info@jamiamadrasa.edu.bd"
            className="hidden lg:inline-flex items-center gap-1.5 text-white/90 hover:text-[#FDF8E8] transition-colors font-ui"
          >
            <Mail className="h-3 w-3 text-[#C59B38]" aria-hidden="true" />
            <span>info@jamiamadrasa.edu.bd</span>
          </a>

          {/* Language Switcher */}
          <div
            role="group"
            aria-label="Language switcher"
            className="inline-flex items-center rounded-full border border-white/20 bg-[#073323]/60 p-0.5 text-[11px]"
          >
            <button
              type="button"
              onClick={() => setActiveLang("bn")}
              aria-pressed={activeLang === "bn"}
              className={`rounded-full px-2 py-0.5 transition-colors cursor-pointer ${
                activeLang === "bn"
                  ? "bg-white/20 font-semibold text-white"
                  : "text-white/75 hover:text-white"
              }`}
            >
              বাংলা
            </button>
            <span className="text-white/25 px-0.5" aria-hidden="true">
              |
            </span>
            <button
              type="button"
              onClick={() => setActiveLang("en")}
              aria-pressed={activeLang === "en"}
              className={`rounded-full px-2 py-0.5 font-ui transition-colors cursor-pointer ${
                activeLang === "en"
                  ? "bg-white/20 font-semibold text-white"
                  : "text-white/75 hover:text-white"
              }`}
            >
              English
            </button>
            <span className="text-white/25 px-0.5" aria-hidden="true">
              |
            </span>
            <button
              type="button"
              onClick={() => setActiveLang("ar")}
              aria-pressed={activeLang === "ar"}
              className={`rounded-full px-2 py-0.5 font-arabic transition-colors cursor-pointer ${
                activeLang === "ar"
                  ? "bg-white/20 font-semibold text-white"
                  : "text-white/75 hover:text-white"
              }`}
            >
              العربية
            </button>
          </div>

          {/* Login Pill */}
          <Link
            href="/login"
            className="inline-flex items-center gap-1 rounded-full border border-white/30 bg-white/10 px-3 py-0.5 font-medium text-white hover:bg-white/20 transition-colors whitespace-nowrap"
          >
            <LogIn className="h-3 w-3 text-[#C59B38]" aria-hidden="true" />
            <span>লগইন | Login</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
