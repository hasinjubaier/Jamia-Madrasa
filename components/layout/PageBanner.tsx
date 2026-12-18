import React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import {
  IslamicGeometricOverlay,
  MosqueArchSilhouette,
} from "@/components/brand/IslamicPattern";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface BannerStat {
  value: string;
  label: string;
}

interface PageBannerProps {
  badgeLabel?: string;
  breadcrumbs?: BreadcrumbItem[];
  titleEn: string;
  subtitleBn: string;
  descriptionBn?: string;
  actions?: React.ReactNode;
  stats?: BannerStat[];
  compact?: boolean;
  overlapBottom?: boolean;
}

export function PageBanner({
  badgeLabel,
  breadcrumbs,
  titleEn,
  subtitleBn,
  descriptionBn,
  actions,
  stats,
  compact = false,
  overlapBottom = false,
}: PageBannerProps) {
  const paddingClass = overlapBottom
    ? "pt-10 pb-20 sm:pt-14 md:pb-24"
    : compact
      ? "py-10 sm:py-12"
      : "py-12 sm:py-16 lg:py-20";

  return (
    <section
      className={`relative overflow-hidden bg-gradient-to-br from-[#073323] via-[#0B4631] to-[#073323] text-white ${
        overlapBottom ? "border-b-2 border-[#C59B38]/80" : ""
      }`}
      aria-labelledby="page-banner-heading"
    >
      {/* Subtle 8-point Islamic geometric line pattern overlay */}
      <IslamicGeometricOverlay className="text-white" />

      {/* Left & Right calm mosque arch silhouettes */}
      <MosqueArchSilhouette
        side="left"
        className="hidden sm:block absolute -left-8 lg:left-4 bottom-0 h-[220px] md:h-[260px] w-auto text-[#041f15] opacity-90"
      />
      <MosqueArchSilhouette
        side="right"
        className="hidden sm:block absolute -right-8 lg:right-4 bottom-0 h-[220px] md:h-[260px] w-auto text-[#041f15] opacity-90"
      />

      {/* Centered Banner Content */}
      <div
        className={`relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center ${paddingClass}`}
      >
        {badgeLabel && (
          <div className="mb-3 inline-flex items-center rounded-full border border-[#C59B38]/55 bg-[#073323]/65 px-4 py-1 text-xs font-medium text-[#FDF8E8] shadow-xs">
            {badgeLabel}
          </div>
        )}

        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav
            aria-label="Breadcrumb"
            className="mb-3 flex flex-wrap items-center justify-center gap-1.5 font-ui text-xs text-white/75"
          >
            {breadcrumbs.map((crumb, index) => (
              <React.Fragment key={`${crumb.label}-${index}`}>
                {index > 0 && (
                  <ChevronRight className="h-3.5 w-3.5 text-[#C59B38]" aria-hidden="true" />
                )}
                {crumb.href ? (
                  <Link
                    href={crumb.href}
                    className="hover:text-[#FDF8E8] transition-colors"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-[#FDF8E8] font-medium">{crumb.label}</span>
                )}
              </React.Fragment>
            ))}
          </nav>
        )}

        <h1
          id="page-banner-heading"
          className="font-serif text-3xl sm:text-4xl lg:text-[46px] font-semibold tracking-tight text-white leading-[1.18]"
        >
          {titleEn}
        </h1>

        <p className="mt-2.5 text-lg sm:text-xl lg:text-2xl font-medium text-[#FDF8E8]">
          {subtitleBn}
        </p>

        {descriptionBn && (
          <p className="mx-auto mt-3 max-w-2xl text-sm sm:text-[15px] leading-relaxed text-white/85">
            {descriptionBn}
          </p>
        )}

        {actions && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3.5">
            {actions}
          </div>
        )}
      </div>

      {/* Optional Translucent Stats Strip (Matches Homepage Hero Mockup) */}
      {stats && stats.length > 0 && (
        <div className="relative z-10 border-t border-white/10 bg-[#073323]/70 backdrop-blur-xs">
          <div className="mx-auto grid max-w-4xl grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-white/15">
            {stats.map((stat) => (
              <div key={stat.label} className="px-4 py-3.5 text-center">
                <div className="text-lg sm:text-xl font-bold text-white tracking-tight">
                  {stat.value}
                </div>
                <div className="mt-0.5 text-[11px] sm:text-xs text-[#FDF8E8]/85">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
