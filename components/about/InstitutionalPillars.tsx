"use client";

import React, { useState } from "react";
import { ArrowRight, Award, BookOpen, ChevronUp, ScrollText } from "lucide-react";
import {
  INSTITUTIONAL_PILLARS,
  type InstitutionalPillar,
} from "@/lib/data/about-content";

const PILLAR_ICONS: Record<InstitutionalPillar["id"], React.ComponentType<{ className?: string }>> = {
  heritage: ScrollText,
  vision: BookOpen,
  affiliation: Award,
};

export function InstitutionalPillars() {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      aria-label="Institutional pillars"
      className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-8 md:pt-12 md:pb-10"
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {INSTITUTIONAL_PILLARS.map((pillar) => {
          const Icon = PILLAR_ICONS[pillar.id];
          const isExpanded = Boolean(expandedIds[pillar.id]);

          return (
            <article
              key={pillar.id}
              className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF8E8] border border-[#C59B38]/35 text-[#0B4631]">
                    <Icon className="h-5 w-5 text-[#C59B38]" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-ui text-base sm:text-lg font-bold text-[#1F2937] leading-snug">
                      {pillar.titleEn}{" "}
                      <span className="font-sans font-semibold text-[#0B4631]">
                        ({pillar.titleBn})
                      </span>
                    </h3>
                    <span className="mt-1.5 inline-flex items-center rounded-full bg-[#FDF8E8] border border-[#C59B38]/35 px-3 py-0.5 text-xs font-semibold text-[#8A691B]">
                      {pillar.tagBn}
                    </span>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[#4B5563]">
                  {pillar.summaryBn}
                </p>

                {isExpanded && (
                  <ul className="mt-4 space-y-2 border-t border-[#E5E7EB] pt-3 text-xs sm:text-[13px] leading-relaxed text-[#1F2937]">
                    {pillar.detailsBn.map((detail, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C59B38]"
                        />
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-5 border-t border-[#E5E7EB] pt-2.5">
                <button
                  type="button"
                  onClick={() => toggleExpanded(pillar.id)}
                  aria-expanded={isExpanded}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#0B4631] hover:text-[#073323] transition-colors cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
                >
                  <span>
                    {isExpanded ? "সংক্ষিপ্ত করুন" : pillar.ctaLabelBn}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
