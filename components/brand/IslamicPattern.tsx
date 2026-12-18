import React from "react";

interface PatternProps {
  className?: string;
}

/**
 * Subtle 8-point Islamic geometric star lattice overlay (6%–10% opacity).
 */
export function IslamicGeometricOverlay({ className = "" }: PatternProps) {
  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full opacity-[0.08] ${className}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern
          id="jamia-islamic-lattice"
          width="72"
          height="72"
          patternUnits="userSpaceOnUse"
        >
          {/* Outer octagonal frame */}
          <path
            d="M36 4L45 14H58V27L68 36L58 45V58H45L36 68L27 58H14V45L4 36L14 27V14H27L36 4Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.9"
          />
          {/* Inner rotated 8-point star */}
          <path
            d="M36 14L42.5 29.5L58 36L42.5 42.5L36 58L29.5 42.5L14 36L29.5 29.5L36 14Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.8"
          />
          <rect
            x="24"
            y="24"
            width="24"
            height="24"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.7"
          />
          <circle cx="36" cy="36" r="3" fill="none" stroke="currentColor" strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#jamia-islamic-lattice)" />
    </svg>
  );
}

/**
 * Calm pointed mosque arch (mihrab) silhouette framing a dome & minaret.
 */
export function MosqueArchSilhouette({
  side = "left",
  className = "",
}: {
  side?: "left" | "right";
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 240 280"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${
        side === "right" ? "-scale-x-100" : ""
      } ${className}`}
    >
      {/* Outer pointed Islamic arch */}
      <path
        d="M24 278V122C24 68 74 34 120 12C166 34 216 68 216 122V278"
        stroke="#C59B38"
        strokeOpacity="0.32"
        strokeWidth="1.6"
      />
      {/* Inner arch trim */}
      <path
        d="M36 278V126C36 78 80 46 120 26C160 46 204 78 204 126V278"
        stroke="#C59B38"
        strokeOpacity="0.2"
        strokeWidth="1"
      />
      {/* Calm Mosque Dome & Minaret Silhouette inside arch */}
      <g fill="currentColor" fillOpacity="0.16">
        {/* Minaret */}
        <rect x="64" y="106" width="14" height="172" rx="2" />
        <path d="M61 106H81L77 96H65L61 106Z" />
        <path d="M71 78C67 84 65 90 65 96H77C77 90 75 84 71 78Z" />
        <rect x="70" y="68" width="2" height="11" />
        {/* Main Dome */}
        <path d="M138 124C112 138 96 160 96 186H180C180 160 164 138 138 124Z" />
        <rect x="137" y="110" width="2" height="15" />
        <circle cx="138" cy="109" r="2.5" />
        {/* Mosque Base */}
        <rect x="86" y="186" width="108" height="92" />
        {/* Small Secondary Dome */}
        <path d="M190 158C178 166 172 176 172 186H204V174C204 167 198 162 190 158Z" />
      </g>
    </svg>
  );
}

/**
 * Gold ornamental divider under section headings.
 */
export function OrnamentalDivider({ className = "" }: PatternProps) {
  return (
    <div
      aria-hidden="true"
      className={`mx-auto flex w-full max-w-[260px] items-center justify-center gap-3 ${className}`}
    >
      <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#C59B38]/70 to-[#C59B38]" />
      <svg
        width="26"
        height="14"
        viewBox="0 0 26 14"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 text-[#C59B38]"
      >
        <path
          d="M13 1L17 7L13 13L9 7L13 1Z"
          stroke="currentColor"
          strokeWidth="1.2"
          fill="#FDF8E8"
        />
        <circle cx="4" cy="7" r="1.5" fill="currentColor" />
        <circle cx="22" cy="7" r="1.5" fill="currentColor" />
      </svg>
      <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#C59B38]/70 to-[#C59B38]" />
    </div>
  );
}
