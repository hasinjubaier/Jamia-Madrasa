import React from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import {
  CAMPUS_GALLERY_ITEMS,
  SHURA_GOVERNANCE_NOTE,
  SHURA_MEMBERS,
  type CampusGalleryItem,
} from "@/lib/data/about-content";

function CampusArchitecturalIllustration({
  variant,
}: {
  variant: CampusGalleryItem["id"];
}) {
  if (variant === "prayer-hall") {
    return (
      <svg
        viewBox="0 0 320 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-full w-full"
      >
        <rect width="320" height="220" fill="#073323" />
        {/* Warm sunlit ceiling archways */}
        <path
          d="M0 185V70C40 40 70 40 106 70V185H0Z"
          fill="#0B4631"
          stroke="#C59B38"
          strokeOpacity="0.45"
        />
        <path
          d="M106 185V52C142 18 178 18 214 52V185H106Z"
          fill="#10573E"
          stroke="#C59B38"
          strokeWidth="1.5"
        />
        <path
          d="M214 185V70C250 40 280 40 320 70V185H214Z"
          fill="#0B4631"
          stroke="#C59B38"
          strokeOpacity="0.45"
        />
        {/* Mihrab Niche */}
        <path
          d="M132 185V106C132 82 146 70 160 62C174 70 188 82 188 106V185H132Z"
          fill="#F8F7F2"
          fillOpacity="0.92"
          stroke="#C59B38"
          strokeWidth="2"
        />
        <path
          d="M142 185V112C142 94 151 84 160 78C169 84 178 94 178 112V185"
          stroke="#0B4631"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
        {/* Hanging Fanous Lanterns */}
        <line x1="80" y1="0" x2="80" y2="56" stroke="#C59B38" strokeWidth="1.2" />
        <path d="M74 56H86L83 70H77L74 56Z" fill="#FDF8E8" stroke="#C59B38" />
        <line x1="160" y1="0" x2="160" y2="42" stroke="#C59B38" strokeWidth="1.5" />
        <path d="M152 42H168L164 60H156L152 42Z" fill="#FDF8E8" stroke="#C59B38" />
        <line x1="240" y1="0" x2="240" y2="56" stroke="#C59B38" strokeWidth="1.2" />
        <path d="M234 56H246L243 70H237L234 56Z" fill="#FDF8E8" stroke="#C59B38" />
        {/* Prayer Carpet Rows */}
        <rect x="0" y="185" width="320" height="35" fill="#0B4631" />
        <line x1="0" y1="185" x2="320" y2="185" stroke="#C59B38" strokeWidth="1.5" />
        <line x1="0" y1="200" x2="320" y2="200" stroke="#C59B38" strokeOpacity="0.45" />
      </svg>
    );
  }

  if (variant === "quiet-library") {
    return (
      <svg
        viewBox="0 0 320 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-full w-full"
      >
        <rect width="320" height="220" fill="#F8F7F2" />
        {/* Arched Library Alcoves */}
        <rect x="16" y="18" width="90" height="156" rx="4" fill="#0B4631" />
        <rect x="115" y="18" width="90" height="156" rx="4" fill="#073323" />
        <rect x="214" y="18" width="90" height="156" rx="4" fill="#0B4631" />
        {/* Bookshelves & Classical Kitabs */}
        {[46, 80, 114, 148].map((shelfY) => (
          <g key={shelfY}>
            <rect x="18" y={shelfY} width="86" height="4" fill="#C59B38" />
            <rect x="117" y={shelfY} width="86" height="4" fill="#C59B38" />
            <rect x="216" y={shelfY} width="86" height="4" fill="#C59B38" />
            {[24, 34, 44, 56, 66, 78, 88].map((bx, i) => (
              <rect
                key={`L-${bx}`}
                x={bx}
                y={shelfY - 20}
                width="7"
                height="20"
                rx="1"
                fill={i % 2 === 0 ? "#FDF8E8" : "#C59B38"}
                fillOpacity={i % 2 === 0 ? 0.85 : 0.75}
              />
            ))}
            {[123, 134, 145, 157, 168, 179, 190].map((bx, i) => (
              <rect
                key={`M-${bx}`}
                x={bx}
                y={shelfY - 20}
                width="8"
                height="20"
                rx="1"
                fill={i % 2 === 0 ? "#C59B38" : "#EAF4EF"}
                fillOpacity={0.82}
              />
            ))}
            {[222, 232, 243, 255, 266, 278, 288].map((bx, i) => (
              <rect
                key={`R-${bx}`}
                x={bx}
                y={shelfY - 20}
                width="7"
                height="20"
                rx="1"
                fill={i % 2 === 0 ? "#EAF4EF" : "#C59B38"}
                fillOpacity={0.82}
              />
            ))}
          </g>
        ))}
        {/* Study Table & Rehal */}
        <rect x="44" y="182" width="232" height="10" rx="2" fill="#0B4631" />
        <rect x="66" y="192" width="10" height="28" fill="#073323" />
        <rect x="244" y="192" width="10" height="28" fill="#073323" />
        {/* Open Kitab on Table */}
        <path
          d="M140 182L160 174L180 182H140Z"
          fill="#FDF8E8"
          stroke="#C59B38"
          strokeWidth="1.5"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 320 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-full w-full"
    >
      {/* Serene Sky & Courtyard */}
      <rect width="320" height="165" fill="#EAF4EF" />
      <rect y="165" width="320" height="55" fill="#F8F7F2" />
      {/* Distant Mosque Dome Skyline */}
      <path
        d="M160 36C140 48 128 66 128 86H192C192 66 180 48 160 36Z"
        fill="#0B4631"
        fillOpacity="0.22"
      />
      <rect x="159" y="24" width="2" height="14" fill="#C59B38" />
      {/* Madrasa Colonnade Facade */}
      <rect x="20" y="76" width="280" height="90" fill="#FFFFFF" stroke="#0B4631" strokeWidth="1.5" />
      <rect x="20" y="72" width="280" height="8" fill="#0B4631" />
      <line x1="20" y1="80" x2="300" y2="80" stroke="#C59B38" strokeWidth="2" />
      {/* Pointed Colonnade Arches */}
      {[36, 90, 144, 198, 252].map((ax) => (
        <path
          key={ax}
          d={`M${ax} 166V116C${ax} 102 ${ax + 12} 94 ${ax + 18} 90C${ax + 24} 94 ${ax + 36} 102 ${ax + 36} 116V166H${ax}Z`}
          fill="#0B4631"
        />
      ))}
      {/* Courtyard Geometric Walk & Greenery */}
      <path d="M120 166L90 220H230L200 166H120Z" fill="#EAF4EF" stroke="#C59B38" strokeOpacity="0.6" />
      <circle cx="52" cy="176" r="14" fill="#0B4631" fillOpacity="0.85" />
      <circle cx="268" cy="176" r="14" fill="#0B4631" fillOpacity="0.85" />
    </svg>
  );
}

export function ShuraAndCampusSection() {
  return (
    <section
      aria-label="Governance and campus infrastructure"
      className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-2 pb-16 md:pb-20"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Left: Majlis-e-Shura & Advisory Committee */}
        <div className="lg:col-span-5 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#1F2937]">
              Majlis-e-Shura &amp; Advisory Committee{" "}
              <span className="font-semibold text-[#0B4631]">
                (পরিচালনা পরিষদ)
              </span>
            </h2>
            <span className="mt-2 inline-flex items-center rounded-full bg-[#FDF8E8] border border-[#C59B38]/35 px-3 py-0.5 text-xs font-semibold text-[#8A691B]">
              শূরা ও পরামর্শক কমিটি
            </span>

            <ol className="mt-4 divide-y divide-[#E5E7EB]/80 text-sm">
              {SHURA_MEMBERS.map((member) => (
                <li
                  key={member.serialBn}
                  className="flex items-baseline gap-2.5 py-2.5 first:pt-1 last:pb-1"
                >
                  <span className="font-bold text-[#0B4631] shrink-0">
                    {member.serialBn}
                  </span>
                  <div className="min-w-0">
                    <span className="font-semibold text-[#1F2937]">
                      {member.nameBn}
                    </span>{" "}
                    <span className="text-xs text-[#4B5563]">
                      ({member.designationBn})
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-5 rounded-lg border border-[#0B4631]/15 bg-[#EAF4EF] p-3.5 flex items-start gap-2.5">
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-[#0B4631] mt-0.5"
              aria-hidden="true"
            />
            <p className="text-xs leading-relaxed text-[#0B4631]">
              {SHURA_GOVERNANCE_NOTE}
            </p>
          </div>
        </div>

        {/* Right: Campus & Infrastructure */}
        <div className="lg:col-span-7 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#1F2937]">
              Campus &amp; Infrastructure{" "}
              <span className="font-semibold text-[#0B4631]">
                (মাদ্রাসা প্রাঙ্গণ ও অবকাঠামো)
              </span>
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#4B5563]">
              নিরিবিলি ইলমী পরিবেশ, প্রশস্ত মসজিদ, সমৃদ্ধ দারুল মুতালাআ ও স্বাস্থ্যসম্মত আবাসিক ব্যবস্থা।
            </p>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {CAMPUS_GALLERY_ITEMS.map((item) => (
                <figure
                  key={item.id}
                  className="group overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F8F7F2] transition-shadow hover:shadow-sm"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden border-b border-[#E5E7EB]">
                    <CampusArchitecturalIllustration variant={item.id} />
                  </div>
                  <figcaption className="p-3 text-center">
                    <p className="text-sm font-bold text-[#1F2937]">
                      {item.titleBn}
                    </p>
                    <p className="font-ui text-xs font-medium text-[#0B4631]">
                      {item.titleEn}
                    </p>
                    <p className="mt-1 text-[11px] leading-snug text-[#4B5563]">
                      {item.captionBn}
                    </p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>

          <div className="mt-5 border-t border-[#E5E7EB] pt-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[#4B5563]">
              ক্যাম্পাস: হাটহাজারী, চট্টগ্রাম, বাংলাদেশ
            </span>
            <Link
              href="/contact"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#0B4631] hover:text-[#073323] transition-colors rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
            >
              <span>ক্যাম্পাস পরিদর্শন ও যোগাযোগ</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
