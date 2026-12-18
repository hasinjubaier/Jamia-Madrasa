import React from "react";
import { connection } from "next/server";
import { getBilingualHijriDate } from "@/lib/hijri";
import { TopUtilityBar } from "@/components/layout/TopUtilityBar";

export async function TopUtilityBarServer() {
  await connection();
  const dateInfo = getBilingualHijriDate(new Date());
  return <TopUtilityBar dateInfo={dateInfo} />;
}

export function TopUtilityBarFallback() {
  return (
    <div className="bg-[#0B4631] text-white border-b border-white/10">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 text-xs sm:px-6 lg:px-8">
        <div className="h-4 w-64 rounded bg-white/10 animate-pulse" />
        <div className="h-5 w-48 rounded bg-white/10 animate-pulse" />
      </div>
    </div>
  );
}
