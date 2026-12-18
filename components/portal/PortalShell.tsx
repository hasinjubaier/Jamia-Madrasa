"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, ShieldCheck } from "lucide-react";
import { MadrasaLogo } from "@/components/brand/MadrasaLogo";
import type { SessionUserDto } from "@/lib/auth/serializer";

interface PortalShellProps {
  user: SessionUserDto;
  titleEn: string;
  subtitleBn: string;
  children: React.ReactNode;
}

export function PortalShell({
  user,
  titleEn,
  subtitleBn,
  children,
}: PortalShellProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen bg-[#F8F7F2] flex flex-col">
      {/* Authenticated Portal Header */}
      <header className="sticky top-0 z-30 border-b border-[#C59B38]/40 bg-[#073323] text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link href={user.portalPath}>
              <MadrasaLogo variant="dark" compact />
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#C59B38]/50 bg-[#0B4631] px-3 py-1 text-xs font-semibold text-[#FDF8E8]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#C59B38]" aria-hidden="true" />
              <span>{user.roleLabelBn}</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:block text-right">
              <p className="text-xs font-bold text-white">{user.nameBn}</p>
              <p className="font-ui text-[11px] text-[#FDF8E8]/80">
                {user.role} • {user.maskedPhone}
              </p>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={signingOut}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#C59B38]/60 bg-[#0B4631] px-4 py-2 text-xs font-semibold text-[#FDF8E8] transition-colors hover:bg-[#C59B38] hover:text-[#073323] disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>লগআউট / Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Portal Subheader */}
      <div className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <p className="font-ui text-xs font-semibold uppercase tracking-wider text-[#8A691B]">
            Jamia Madrasa Secure Portal • {user.roleLabelEn}
          </p>
          <h1 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-[#0B4631]">
            {titleEn}
          </h1>
          <p className="mt-0.5 text-sm sm:text-base font-medium text-[#4B5563]">
            {subtitleBn}
          </p>
        </div>
      </div>

      {/* Main Portal Body */}
      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </div>
    </div>
  );
}
