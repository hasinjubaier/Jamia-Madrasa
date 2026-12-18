"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HeartHandshake, Menu, UserPlus, X } from "lucide-react";
import { MadrasaLogo } from "@/components/brand/MadrasaLogo";

export interface NavItem {
  label: string;
  labelBn: string;
  href: string;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Home", labelBn: "মূল পাতা", href: "/" },
  { label: "About Us", labelBn: "পরিচিতি", href: "/about" },
  { label: "Departments", labelBn: "বিভাগসমূহ", href: "/departments" },
  { label: "Admission", labelBn: "ভর্তি", href: "/admission" },
  { label: "Lillah Donation", labelBn: "লিল্লাহ অনুদান", href: "/donation" },
  { label: "Results", labelBn: "ফলাফল", href: "/results" },
  { label: "Darul Ifta", labelBn: "দারুল ইফতা", href: "/darul-ifta" },
  { label: "Notice Board", labelBn: "নোটিশ", href: "/notices" },
  { label: "Contact", labelBn: "যোগাযোগ", href: "/contact" },
];

export function MainNavbar() {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pendingTarget, setPendingTarget] = useState<{
    href: string;
    fromPath: string;
  } | null>(null);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [drawerOpen]);

  const effectivePath =
    pendingTarget && pendingTarget.fromPath === pathname
      ? pendingTarget.href
      : pathname;

  const isActive = (href: string) => {
    if (href === "/") return effectivePath === "/";
    return effectivePath === href || effectivePath.startsWith(`${href}/`);
  };

  const handleNavClick = (href: string) => {
    if (href !== pathname) {
      setPendingTarget({ href, fromPath: pathname });
    }
    setDrawerOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#E5E7EB] shadow-[0_1px_3px_rgba(11,70,49,0.05)] print:hidden">
        <div className="mx-auto flex h-[74px] max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand Logo */}
          <Link
            href="/"
            prefetch={true}
            onClick={() => handleNavClick("/")}
            className="shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4631] rounded-lg"
            aria-label="Jamia Madrasa Home"
          >
            <MadrasaLogo variant="light" />
          </Link>

          {/* Center: Desktop Navigation Links (>= 1024px) */}
          <nav
            aria-label="Main navigation"
            className="hidden lg:flex items-center gap-3.5 xl:gap-5"
          >
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  onClick={() => handleNavClick(item.href)}
                  aria-current={active ? "page" : undefined}
                  className={`relative py-2 font-ui text-[12.5px] xl:text-[13.5px] whitespace-nowrap transition-colors ${
                    active
                      ? "font-semibold text-[#0B4631]"
                      : "font-medium text-[#1F2937] hover:text-[#0B4631]"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[#0B4631] transition-all duration-150"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right: Dual CTA Pills (>= 1024px) */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <Link
              href="/admission"
              prefetch={true}
              onClick={() => handleNavClick("/admission")}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#0B4631]/40 bg-white px-3.5 xl:px-4 py-2 font-ui text-xs font-semibold text-[#0B4631] hover:bg-[#EAF4EF] hover:border-[#0B4631] transition-colors whitespace-nowrap"
            >
              <span>Apply for Admission</span>
            </Link>
            <Link
              href="/donation"
              prefetch={true}
              onClick={() => handleNavClick("/donation")}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#C59B38] hover:bg-[#B0882C] px-3.5 xl:px-4 py-2 font-ui text-xs font-semibold text-white shadow-sm transition-colors whitespace-nowrap"
            >
              <span>Donate to Lillah Fund</span>
            </Link>
          </div>

          {/* Mobile Hamburger Trigger (< 1024px) */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            className="lg:hidden inline-flex items-center justify-center rounded-lg border border-[#E5E7EB] bg-white p-2.5 text-[#0B4631] hover:bg-[#EAF4EF] transition-colors cursor-pointer"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Menu Drawer (< 1024px) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation drawer"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-[#073323]/60 backdrop-blur-xs transition-opacity"
            onClick={() => setDrawerOpen(false)}
          />

          {/* Slide-over Panel */}
          <div className="fixed inset-y-0 right-0 flex w-full max-w-[320px] flex-col bg-[#FFFFFF] shadow-2xl border-l border-[#E5E7EB]">
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#F8F7F2] px-4 py-3.5">
              <MadrasaLogo variant="light" compact />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg border border-[#E5E7EB] bg-white p-2 text-[#1F2937] hover:bg-[#EAF4EF] hover:text-[#0B4631] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Navigation Links */}
            <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={true}
                    onClick={() => handleNavClick(item.href)}
                    className={`flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm transition-colors ${
                      active
                        ? "bg-[#EAF4EF] font-semibold text-[#0B4631] border-l-4 border-[#0B4631]"
                        : "font-medium text-[#1F2937] hover:bg-[#F8F7F2] hover:text-[#0B4631]"
                    }`}
                  >
                    <span className="font-ui">{item.label}</span>
                    <span className="text-xs text-[#4B5563]">{item.labelBn}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Drawer CTA Footer */}
            <div className="border-t border-[#E5E7EB] bg-[#F8F7F2] p-4 space-y-2.5">
              <Link
                href="/admission"
                onClick={() => setDrawerOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-[#0B4631] bg-white px-4 py-2.5 font-ui text-xs font-semibold text-[#0B4631] hover:bg-[#EAF4EF] transition-colors"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>Apply for Admission</span>
              </Link>
              <Link
                href="/donation"
                onClick={() => setDrawerOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#C59B38] hover:bg-[#B0882C] px-4 py-2.5 font-ui text-xs font-semibold text-white shadow-sm transition-colors"
              >
                <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                <span>Donate to Lillah Fund</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
