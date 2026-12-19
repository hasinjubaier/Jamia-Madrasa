"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  Calendar,
  ClipboardCheck,
  DoorOpen,
  FileCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Scale,
  ShieldCheck,
  UserCircle2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { MadrasaLogo } from "@/components/brand/MadrasaLogo";
import type { SessionUserDto } from "@/lib/auth/serializer";

interface SidebarNavItem {
  key: string;
  labelBn: string;
  labelEn: string;
  href: string;
  iconName:
    | "dashboard"
    | "students"
    | "admissions"
    | "hifz"
    | "gatepass"
    | "khoraki"
    | "fatwa"
    | "sms"
    | "audit";
}

function renderNavIcon(name: SidebarNavItem["iconName"]) {
  const cls = "h-4 w-4 shrink-0";
  switch (name) {
    case "students":
      return <Users className={cls} aria-hidden="true" />;
    case "admissions":
      return <ClipboardCheck className={cls} aria-hidden="true" />;
    case "hifz":
      return <BookOpen className={cls} aria-hidden="true" />;
    case "gatepass":
      return <DoorOpen className={cls} aria-hidden="true" />;
    case "khoraki":
      return <Wallet className={cls} aria-hidden="true" />;
    case "fatwa":
      return <Scale className={cls} aria-hidden="true" />;
    case "sms":
      return <MessageSquare className={cls} aria-hidden="true" />;
    case "audit":
      return <FileCheck className={cls} aria-hidden="true" />;
    default:
      return <LayoutDashboard className={cls} aria-hidden="true" />;
  }
}

function getSidebarNavForRole(role: string): SidebarNavItem[] {
  if (role === "GUARDIAN") {
    return [
      {
        key: "overview",
        labelBn: "অভিভাবক ড্যাশবোর্ড",
        labelEn: "Overview",
        href: "/portal/guardian",
        iconName: "dashboard",
      },
      {
        key: "hifz",
        labelBn: "দৈনিক হিফজ ও সবক",
        labelEn: "Hifz Progress",
        href: "/portal/guardian#hifz-history",
        iconName: "hifz",
      },
      {
        key: "gatepass",
        labelBn: "বোর্ডিং ও গেটপাস আবেদন",
        labelEn: "Gatepass",
        href: "/portal/guardian#gatepass-section",
        iconName: "gatepass",
      },
      {
        key: "khoraki",
        labelBn: "মাসিক খোরাকি ও রসিদ",
        labelEn: "Khoraki & Receipts",
        href: "/portal/guardian#khoraki-ledger",
        iconName: "khoraki",
      },
      {
        key: "sms",
        labelBn: "SMS অ্যালার্ট লগ",
        labelEn: "SMS Notification Log",
        href: "/portal/guardian#sms-alerts",
        iconName: "sms",
      },
    ];
  }

  if (role === "HIFZ_USTAD") {
    return [
      {
        key: "overview",
        labelBn: "উস্তাদ ড্যাশবোর্ড",
        labelEn: "Dashboard",
        href: "/portal/ustad",
        iconName: "dashboard",
      },
      {
        key: "hifz",
        labelBn: "হিফজ ও সবক এন্ট্রি",
        labelEn: "Daily Sabaq Entry",
        href: "/portal/ustad#sabaq-entry",
        iconName: "hifz",
      },
      {
        key: "gatepass",
        labelBn: "বোর্ডিং ও গেটপাস",
        labelEn: "Pending Approvals",
        href: "/portal/ustad#gatepass-queue",
        iconName: "gatepass",
      },
      {
        key: "results",
        labelBn: "ফলাফল পোর্টাল",
        labelEn: "Public Results View",
        href: "/results",
        iconName: "students",
      },
      {
        key: "notices",
        labelBn: "নোটিশ বোর্ড",
        labelEn: "Notice Board",
        href: "/notices",
        iconName: "sms",
      },
    ];
  }

  if (role === "CHIEF_MUFTI" || role === "MUFTI_SANI") {
    const items: SidebarNavItem[] = [
      {
        key: "overview",
        labelBn: "দারুল ইফতা ও ফতোয়া অনুমোদন",
        labelEn: "Darul Ifta Workbench",
        href: "/portal/mufti",
        iconName: "fatwa",
      },
      {
        key: "archive",
        labelBn: "পাবলিক ফতোয়া আর্কাইভ",
        labelEn: "Public Fatwa Archive",
        href: "/darul-ifta",
        iconName: "hifz",
      },
    ];

    if (role === "CHIEF_MUFTI") {
      items.push({
        key: "security",
        labelBn: "নিরাপত্তা ও অডিট Logs",
        labelEn: "Security & Audit",
        href: "/portal/admin/security",
        iconName: "audit",
      });
    }

    items.push({
      key: "notices",
      labelBn: "নোটিশ ও কুতুবখানা",
      labelEn: "Notices & Library",
      href: "/notices",
      iconName: "sms",
    });

    return items;
  }

  // MUHTAMIM, NAZIM_E_TALIMAT, ACCOUNTANT
  const adminItems: SidebarNavItem[] = [
    {
      key: "overview",
      labelBn: "ড্যাশবোর্ড / Overview",
      labelEn: "Admin Dashboard",
      href: "/portal/admin",
      iconName: "dashboard",
    },
    {
      key: "khoraki",
      labelBn: "খোরাকি ও লিল্লাহ Accounts",
      labelEn: "Shariah Financial Ledger",
      href: "/portal/admin/accounts",
      iconName: "khoraki",
    },
    {
      key: "students",
      labelBn: "ভর্তি ও শিক্ষার্থী তালিকা",
      labelEn: "Admissions & Students",
      href: "/admission",
      iconName: "students",
    },
    {
      key: "results",
      labelBn: "ফলাফল ও হিফজ ট্র্যাকার",
      labelEn: "Results & Hifz",
      href: "/results",
      iconName: "hifz",
    },
  ];

  if (role === "MUHTAMIM" || role === "NAZIM_E_TALIMAT") {
    adminItems.push(
      {
        key: "users",
        labelBn: "ব্যবহারকারী ও স্টাফ",
        labelEn: "Users & Roles",
        href: "/portal/admin/users",
        iconName: "students",
      },
      {
        key: "admissions",
        labelBn: "ভর্তি ও নোটিশ CMS",
        labelEn: "Admissions & CMS",
        href: "/portal/admin/admissions",
        iconName: "admissions",
      },
      {
        key: "audit",
        labelBn: "নিরাপত্তা ও অডিট Logs",
        labelEn: "Security & Audit Trail",
        href: "/portal/admin/security",
        iconName: "audit",
      }
    );
  }

  adminItems.push({
    key: "fatwa",
    labelBn: "দারুল ইফতা আর্কাইভ",
    labelEn: "Darul Ifta",
    href: "/darul-ifta",
    iconName: "fatwa",
  });

  return adminItems;
}

interface PortalShellProps {
  user: SessionUserDto;
  titleEn: string;
  subtitleBn: string;
  dateLabel?: string;
  notificationCount?: number;
  children: React.ReactNode;
}

export function PortalShell({
  user,
  titleEn,
  subtitleBn,
  dateLabel,
  notificationCount = 0,
  children,
}: PortalShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [signingOut, setSigningOut] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeKey, setActiveKey] = useState("overview");

  const navItems = getSidebarNavForRole(user.role);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileMenuOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileMenuOpen]);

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

  function renderSidebarInner(onNavigate?: () => void) {
    return (
      <div className="flex h-full flex-col justify-between bg-[#073323] text-white">
        <div>
          {/* Sidebar Brand Header */}
          <div className="border-b border-white/10 px-5 py-5">
            <Link href={user.portalPath} onClick={onNavigate}>
              <MadrasaLogo variant="dark" compact />
            </Link>
            <p className="mt-3 text-[11px] font-semibold tracking-wider text-[#C59B38] uppercase">
              {user.roleLabelBn} • {user.roleLabelEn}
            </p>
          </div>

          {/* Role-Filtered Navigation */}
          <nav
            aria-label="Portal Navigation"
            className="space-y-1.5 px-3 py-5"
          >
            {navItems.map((item) => {
              const baseHref = item.href.split("#")[0];
              const isSelected =
                pathname === baseHref ||
                (item.href.includes("#") && activeKey === item.key);
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={() => {
                    setActiveKey(item.key);
                    onNavigate?.();
                  }}
                  className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm transition-colors ${
                    isSelected
                      ? "bg-[#0B4631] font-semibold text-white ring-1 ring-[#C59B38]/40 shadow-xs"
                      : "text-white/80 hover:bg-[#0B4631]/60 hover:text-white"
                  }`}
                >
                  <span
                    className={
                      isSelected ? "text-[#C59B38]" : "text-white/70"
                    }
                  >
                    {renderNavIcon(item.iconName)}
                  </span>
                  <div className="min-w-0 leading-tight">
                    <p className="truncate text-[13px]">{item.labelBn}</p>
                    <p className="truncate font-ui text-[10px] text-white/60">
                      {item.labelEn}
                    </p>
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Authenticated Profile & Sign Out */}
        <div className="border-t border-white/10 p-4 space-y-3">
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0B4631]/70 p-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#C59B38]/60 bg-[#073323] text-[#C59B38]">
              <UserCircle2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">
                {user.nameBn}
              </p>
              <p className="truncate font-ui text-[10px] text-[#FDF8E8]/75">
                {user.roleLabelEn} • {user.maskedPhone}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#C59B38]/55 bg-[#0B4631] px-4 py-2 text-xs font-semibold text-[#FDF8E8] transition-colors hover:bg-[#C59B38] hover:text-[#073323] disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>লগআউট • Sign Out</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7F2] flex">
      {/* Desktop Left Sidebar (>= 1024px) */}
      <aside className="hidden lg:block lg:w-64 xl:w-72 shrink-0 border-r border-[#C59B38]/25 bg-[#073323]">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {renderSidebarInner()}
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer (< 1024px) */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Portal Navigation Drawer"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-[#073323] shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close portal menu"
              className="absolute right-3 top-3 z-20 inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-[#0B4631] text-white"
            >
              <X className="h-5 w-5" />
            </button>
            {renderSidebarInner(() => setMobileMenuOpen(false))}
          </div>
        </div>
      )}

      {/* Right Main Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Crisp White Operational Topbar */}
        <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open portal navigation"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] bg-[#F8F7F2] text-[#0B4631] hover:bg-[#EAF4EF] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="min-w-0">
                <h1 className="truncate font-serif text-lg sm:text-xl font-semibold text-[#0B4631]">
                  {titleEn}
                </h1>
                <p className="truncate text-xs sm:text-sm text-[#4B5563]">
                  {subtitleBn}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              {dateLabel && (
                <span className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F8F7F2] px-3 py-1.5 text-xs font-medium text-[#1F2937]">
                  <Calendar className="h-3.5 w-3.5 text-[#C59B38]" aria-hidden="true" />
                  <span>{dateLabel}</span>
                </span>
              )}

              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0B4631]/20 bg-[#EAF4EF] px-3 py-1.5 text-xs font-semibold text-[#0B4631]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0B4631]" aria-hidden="true" />
                <span className="font-ui">2FA Active</span>
              </span>

              <span
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-[#F8F7F2] text-[#0B4631]"
                title="Notifications"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {notificationCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 font-ui text-[10px] font-bold text-white">
                    {notificationCount}
                  </span>
                )}
              </span>

              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F8F7F2] px-3 py-1.5 text-xs font-semibold text-[#1F2937]">
                <ClipboardCheck className="h-3.5 w-3.5 text-[#C59B38]" aria-hidden="true" />
                <span>{user.nameBn}</span>
              </span>

              <button
                type="button"
                onClick={handleLogout}
                disabled={signingOut}
                aria-label="Sign out"
                className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F8F7F2] px-3 text-xs font-semibold text-[#0B4631] hover:bg-[#EAF4EF] lg:hidden"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <div className="flex-1 p-4 sm:p-6 lg:p-8">{children}</div>
      </div>
    </div>
  );
}
