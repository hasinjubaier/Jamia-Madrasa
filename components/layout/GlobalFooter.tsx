import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Mail,
  MapPin,
  Phone,
  Send,
} from "lucide-react";
import { MadrasaLogo } from "@/components/brand/MadrasaLogo";

const QUICK_LINKS = [
  { label: "Home (মূল পাতা)", href: "/" },
  { label: "Academic Departments (বিভাগ ও নেসাব)", href: "/departments" },
  { label: "Online Admission (অনলাইন ভর্তি)", href: "/admission" },
  { label: "Exam Results & Hifz Tracker (ফলাফল ও হিফজ)", href: "/results" },
  { label: "Online Darul Ifta (ফতোয়া বিভাগ)", href: "/darul-ifta" },
  { label: "Notice Board (নোটিশ ও বিজ্ঞপ্তি)", href: "/notices" },
  { label: "Privacy Policy & Terms (নীতিমালা)", href: "/privacy-policy" },
];

export function GlobalFooter() {
  return (
    <footer className="bg-[#0B4631] text-white border-t-4 border-[#C59B38] print:hidden">
      <div className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Logo, Bangla Mission & Social Icon Circles */}
          <div className="space-y-4">
            <MadrasaLogo variant="dark" />
            <p className="text-xs sm:text-[13px] leading-relaxed text-white/85">
              জামিয়া মাদ্রাসা ঐতিহ্যবাহী দ্বীনি ও কওমি শিক্ষাব্যবস্থার অন্যতম
              আদর্শিক ও নির্ভরযোগ্য প্রতিষ্ঠান। ইলম, আমল ও আখলাকের সমন্বয়ে জাতি
              গড়ার নিরলস প্রচেষ্টা।
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href="#facebook"
                aria-label="Jamia Madrasa Facebook"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#C59B38] text-[#073323] hover:bg-[#FDF8E8] transition-colors"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5H16.7V5c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V11H7.3v3H10v8h3.5z" />
                </svg>
              </a>
              <a
                href="#youtube"
                aria-label="Jamia Madrasa YouTube"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#C59B38] text-[#073323] hover:bg-[#FDF8E8] transition-colors"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8zM10 15.2V8.8l5.2 3.2-5.2 3.2z" />
                </svg>
              </a>
              <a
                href="#telegram"
                aria-label="Jamia Madrasa Telegram"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#C59B38] text-[#073323] hover:bg-[#FDF8E8] transition-colors"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href="tel:+8801712345678"
                aria-label="Call Jamia Madrasa"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#C59B38] text-[#073323] hover:bg-[#FDF8E8] transition-colors"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href="mailto:info@jamiamadrasa.edu.bd"
                aria-label="Email Jamia Madrasa"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#C59B38] text-[#073323] hover:bg-[#FDF8E8] transition-colors"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h2 className="text-sm font-semibold text-[#FDF8E8] border-b border-white/15 pb-2.5 mb-4">
              কুইক লিংক • <span className="font-ui">Quick Links</span>
            </h2>
            <ul className="space-y-2.5 text-xs sm:text-[13px]">
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="group inline-flex items-center gap-2 text-white/85 hover:text-[#FDF8E8] transition-colors"
                  >
                    <ArrowRight
                      className="h-3 w-3 shrink-0 text-[#C59B38] transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                    <span>{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Official Bank Accounts & Mobile Financial Services */}
          <div>
            <h2 className="text-sm font-semibold text-[#FDF8E8] border-b border-white/15 pb-2.5 mb-4">
              অফিসিয়াল অনুদান অ্যাকাউন্ট •{" "}
              <span className="font-ui">Bank Accounts</span>
            </h2>
            <div className="space-y-3.5 text-xs sm:text-[13px] text-white/85">
              <div>
                <p className="font-semibold text-white flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C59B38]" />
                  <span className="font-ui">Islami Bank Bangladesh PLC</span>
                </p>
                <p className="pl-3 mt-0.5 text-white/80">
                  শাখা: হাটহাজারী | অ্যাকাউন্ট নং:{" "}
                  <span className="font-ui tabular-nums">20501230201458910</span>
                </p>
                <p className="pl-3 text-white/80">
                  নাম: <span className="font-ui">Jamia Madrasa (Lillah Boarding)</span>
                </p>
              </div>

              <div>
                <p className="font-semibold text-white flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C59B38]" />
                  <span className="font-ui">Al-Arafah Islami Bank PLC</span>
                </p>
                <p className="pl-3 mt-0.5 text-white/80">
                  শাখা: হাটহাজারী | অ্যাকাউন্ট নং:{" "}
                  <span className="font-ui tabular-nums">0151020045678</span>
                </p>
              </div>

              <div>
                <p className="font-semibold text-white flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C59B38]" />
                  <span>
                    <span className="font-ui">Mobile Financial Services</span> (মার্চেন্ট পেমেন্ট)
                  </span>
                </p>
                <p className="pl-3 mt-0.5 font-ui text-white/80 tabular-nums">
                  bKash Merchant: 01712-345678
                </p>
                <p className="pl-3 font-ui text-white/80 tabular-nums">
                  Nagad Merchant: 01712-345678
                </p>
              </div>
            </div>
          </div>

          {/* Column 4: Campus Address & Contact */}
          <div>
            <h2 className="text-sm font-semibold text-[#FDF8E8] border-b border-white/15 pb-2.5 mb-4">
              ঠিকানা ও যোগাযোগ • <span className="font-ui">Contact Us</span>
            </h2>
            <ul className="space-y-3 text-xs sm:text-[13px] text-white/85">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-[#C59B38] mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-medium text-white">
                    মাদ্রাসা ক্যাম্পাস: হাটহাজারী, চট্টগ্রাম, বাংলাদেশ
                  </p>
                  <p className="font-ui text-white/75 text-[11px] mt-0.5">
                    Hathazari, Chattogram, Bangladesh
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#C59B38] mt-0.5" aria-hidden="true" />
                <p className="font-ui tabular-nums">
                  হেল্পলাইন: +880 1712-345678, +880 1712-345679
                </p>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#C59B38] mt-0.5" aria-hidden="true" />
                <a
                  href="mailto:info@jamiamadrasa.edu.bd"
                  className="font-ui hover:text-[#FDF8E8] transition-colors"
                >
                  ইমেইল: info@jamiamadrasa.edu.bd
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-[#C59B38] mt-0.5" aria-hidden="true" />
                <div>
                  <p>অফিস সময়: শনি–বৃহস্পতি সকাল ৮:০০ – বিকাল ৫:০০</p>
                  <p className="text-[11px] text-white/75">(শুক্রবার বন্ধ)</p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Copyright & Registration Strip */}
      <div className="bg-[#073323] border-t border-white/10">
        <div className="mx-auto flex max-w-[1380px] flex-col sm:flex-row items-center justify-between gap-2 px-4 py-3.5 text-[11px] sm:text-xs text-white/80 sm:px-6 lg:px-8 text-center sm:text-left">
          <p>
            © ২০২৬ জামিয়া মাদ্রাসা • সর্বস্বত্ব সংরক্ষিত |{" "}
            <span className="font-ui">All Rights Reserved. Govt. Reg. No. QW-1448</span>
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 text-white/75">
            <Link href="/privacy-policy" className="hover:text-[#FDF8E8] transition-colors">
              গোপনীয়তা নীতি
            </Link>
            <span aria-hidden="true">|</span>
            <Link href="/privacy-policy" className="hover:text-[#FDF8E8] transition-colors">
              আইনি পলিসি
            </Link>
            <span aria-hidden="true">|</span>
            <Link href="/privacy-policy" className="hover:text-[#FDF8E8] transition-colors">
              শর্তাবলী
            </Link>
            <span aria-hidden="true">|</span>
            <span className="font-ui text-[#FDF8E8]/90">Developed by IT Dept</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
