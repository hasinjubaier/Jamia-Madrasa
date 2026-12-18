"use client";

import React, { useEffect, useRef, useState } from "react";
import { Play, Video, X } from "lucide-react";
import type { BayanVideoItem } from "@/lib/library/media";

function MosqueMinbarThumbnail() {
  return (
    <svg
      viewBox="0 0 144 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-24 w-32 sm:h-24 sm:w-36 shrink-0 rounded-lg border border-[#E5E7EB]"
    >
      <defs>
        <linearGradient id="minbarBg" x1="0" y1="0" x2="144" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#EAF4EF" />
          <stop offset="1" stopColor="#FDF8E8" />
        </linearGradient>
      </defs>
      <rect width="144" height="96" fill="url(#minbarBg)" />
      {/* Mihrab arch silhouette */}
      <path
        d="M36 96V42C36 22 52 12 72 12C92 12 108 22 108 42V96"
        fill="#0B4631"
        fillOpacity="0.12"
        stroke="#0B4631"
        strokeOpacity="0.3"
        strokeWidth="1.5"
      />
      {/* Stylized Minbar & Mic */}
      <path d="M58 84H86V56L72 44L58 56V84Z" fill="#0B4631" fillOpacity="0.82" />
      <circle cx="72" cy="36" r="6" fill="#C59B38" />
      <path d="M22 96V64L30 56L38 64V96" fill="#0B4631" fillOpacity="0.2" />
      <path d="M106 96V64L114 56L122 64V96" fill="#0B4631" fillOpacity="0.2" />
    </svg>
  );
}

export function BayanArchiveGrid({ bayans }: { bayans: BayanVideoItem[] }) {
  const [activeVideo, setActiveVideo] = useState<BayanVideoItem | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!activeVideo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveVideo(null);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeVideo]);

  function handleClose() {
    setActiveVideo(null);
    setTimeout(() => {
      triggerRef.current?.focus();
    }, 0);
  }

  return (
    <section aria-label="Mahfil and Bayan Audio Video Archive">
      <div className="mb-4 flex items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF8E8] text-[#8A691B]">
          <Video className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#1F2937]">
            মাহফিল ও বয়ান আর্কাইভ{" "}
            <span className="font-ui text-sm sm:text-base font-semibold text-[#0B4631]">
              (Mahfil &amp; Bayan Archive)
            </span>
          </h2>
          <p className="text-xs text-[#4B5563]">
            জামিয়ার বার্ষিক মাহফিল ও উলামায়ে কেরামের বয়ান
          </p>
        </div>
      </div>

      {bayans.length === 0 ? (
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 text-center text-xs text-[#4B5563]">
          কোনো মাহফিল বা বয়ান ভিডিও এখনো যুক্ত হয়নি।
        </div>
      ) : (
        <div className="space-y-3.5">
          {bayans.map((bayan) => (
            <article
              key={bayan.id}
              className="flex flex-col gap-3 rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:flex-row sm:items-center"
            >
              {/* Lightweight Architectural Mosque Thumbnail (Zero Eager YouTube Iframe) */}
              <div className="relative w-fit shrink-0">
                <MosqueMinbarThumbnail />
                <span className="absolute bottom-1.5 right-1.5 rounded bg-[#1F2937]/85 px-1.5 py-0.5 font-ui text-[10px] font-bold text-white">
                  {bayan.durationLabel}
                </span>
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <h3 className="text-sm sm:text-[15px] font-bold leading-snug text-[#1F2937]">
                    {bayan.titleBn}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#4B5563]">
                    {bayan.authorOrSpeaker}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    triggerRef.current = e.currentTarget;
                    setActiveVideo(bayan);
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#C59B38] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#B0882C] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4631]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>প্লে করুন / Watch Video</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Privacy-Enhanced YouTube Facade Modal (Loaded ONLY on Click) */}
      {activeVideo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeVideo.titleBn}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#073323]/75 p-4 backdrop-blur-xs"
          onClick={handleClose}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-2xl border border-[#C59B38]/40 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#F8F7F2] px-5 py-3.5">
              <div className="min-w-0">
                <h3 className="truncate text-sm sm:text-base font-bold text-[#1F2937]">
                  {activeVideo.titleBn}
                </h3>
                <p className="text-xs text-[#4B5563]">
                  {activeVideo.authorOrSpeaker} • {activeVideo.durationLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="ভিডিও বন্ধ করুন (Close Video)"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#1F2937] hover:bg-[#EAF4EF] hover:text-[#0B4631] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="relative aspect-video w-full bg-black">
              <iframe
                src={activeVideo.embedUrl}
                title={activeVideo.titleBn}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
