import React from "react";
import { Globe, Mail, MapPin, Navigation } from "lucide-react";

const GOOGLE_MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=Hathazari,+Chattogram+4330,+Bangladesh";

export function CampusMapCard() {
  return (
    <section
      aria-label="Campus Location and Address"
      className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] border-t-4 border-t-[#0B4631] bg-white p-5 sm:p-6 shadow-sm"
    >
      <div>
        <div className="mb-4 flex items-center gap-2 border-b border-[#E5E7EB] pb-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF4EF] text-[#0B4631]">
            <MapPin className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="text-base sm:text-lg font-bold text-[#1F2937]">
            মাদ্রাসার অবস্থান ও ঠিকানা •{" "}
            <span className="font-ui text-sm sm:text-base font-semibold text-[#0B4631]">
              Campus Location &amp; Address
            </span>
          </h2>
        </div>

        {/* Lightweight Stylized Campus Vector Map Preview (Zero Third-Party Script Bloat) */}
        <div className="relative overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#EFECE3]">
          <svg
            viewBox="0 0 480 220"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="Stylized map centered on Jamia Madrasa Campus, Hathazari, Chattogram"
            className="h-52 sm:h-56 w-full object-cover"
          >
            {/* Park & Campus Zones */}
            <rect width="480" height="220" fill="#EAE6DC" />
            <rect x="195" y="42" width="160" height="128" rx="12" fill="#DCEADE" stroke="#0B4631" strokeOpacity="0.22" />
            <rect x="220" y="65" width="44" height="32" rx="4" fill="#FFFFFF" stroke="#C59B38" strokeOpacity="0.5" />
            <rect x="275" y="65" width="54" height="32" rx="4" fill="#FFFFFF" stroke="#C59B38" strokeOpacity="0.5" />
            <rect x="230" y="108" width="90" height="40" rx="4" fill="#FFFFFF" stroke="#0B4631" strokeOpacity="0.3" />

            {/* Roads & Highway */}
            <path d="M-10 92 Q 160 70 245 25 L 330 -10" stroke="#FFFFFF" strokeWidth="14" strokeLinecap="round" />
            <path d="M-10 92 Q 160 70 245 25 L 330 -10" stroke="#D1D5DB" strokeWidth="1.5" strokeDasharray="6 6" />
            <path d="M75 -10 L 148 230" stroke="#FFFFFF" strokeWidth="10" />
            <path d="M180 185 L 480 185" stroke="#FFFFFF" strokeWidth="10" />

            <text
              x="82"
              y="66"
              fill="#4B5563"
              fontSize="9"
              fontWeight="600"
              transform="rotate(-14 82 66)"
            >
              Chattogram–Rangamati Highway
            </text>

            {/* Campus Marker Pin */}
            <circle cx="275" cy="108" r="24" fill="#0B4631" fillOpacity="0.14" />
            <path
              d="M275 74C264.5 74 256 82.5 256 93C256 106.5 275 126 275 126C275 126 294 106.5 294 93C294 82.5 285.5 74 275 74Z"
              fill="#0B4631"
            />
            <circle cx="275" cy="92" r="7" fill="#C59B38" />

            <rect x="302" y="82" width="152" height="44" rx="8" fill="#FFFFFF" fillOpacity="0.94" stroke="#E5E7EB" />
            <text x="312" y="99" fill="#0B4631" fontSize="10.5" fontWeight="700">
              জামিয়া মাদ্রাসা প্রধান ক্যাম্পাস
            </text>
            <text x="312" y="115" fill="#4B5563" fontSize="9.5" fontWeight="600">
              হাটহাজারী, চট্টগ্রাম ৪৩৩০
            </text>
          </svg>
        </div>

        {/* Bilingual Full Address Details */}
        <div className="mt-5 space-y-2.5 text-xs sm:text-sm text-[#1F2937]">
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C59B38]" aria-hidden="true" />
            <div>
              <p className="font-bold text-[#0B4631]">
                ঠিকানা / Full Address:
              </p>
              <p className="mt-0.5 leading-relaxed">
                জামিয়া মাদ্রাসা (Jamia Madrasa), হাটহাজারী পৌরসভা, হাটহাজারী, চট্টগ্রাম ৪৩৩০, বাংলাদেশ।
              </p>
              <p className="font-ui text-xs text-[#4B5563]">
                Hathazari Municipality, Hathazari, Chattogram 4330, Bangladesh.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-[#4B5563]">
            <a
              href="mailto:info@jamiamadrasa.edu.bd"
              className="inline-flex items-center gap-1.5 font-ui font-medium text-[#0B4631] hover:underline"
            >
              <Mail className="h-3.5 w-3.5 text-[#C59B38]" aria-hidden="true" />
              <span>info@jamiamadrasa.edu.bd</span>
            </a>
            <span className="inline-flex items-center gap-1.5 font-ui">
              <Globe className="h-3.5 w-3.5 text-[#C59B38]" aria-hidden="true" />
              <span>www.jamiamadrasa.edu.bd</span>
            </span>
          </div>
        </div>
      </div>

      {/* External Google Maps CTA */}
      <div className="mt-6">
        <a
          href={GOOGLE_MAPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#C59B38] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#B0882C] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4631]"
        >
          <span className="font-ui">Open in Google Maps →</span>
          <span>(গুগল ম্যাপে দেখুন)</span>
          <Navigation className="h-4 w-4 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
