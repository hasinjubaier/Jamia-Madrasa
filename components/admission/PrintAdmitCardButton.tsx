"use client";

import React from "react";
import { Printer } from "lucide-react";

export function PrintAdmitCardButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#0B4631]/35 bg-white hover:bg-[#EAF4EF] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0B4631] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
    >
      <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>প্রিন্ট করুন (Print)</span>
    </button>
  );
}
