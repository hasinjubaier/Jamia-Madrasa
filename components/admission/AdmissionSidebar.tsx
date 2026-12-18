import React from "react";
import { CheckCircle2, Clock, Download, Mail, Phone } from "lucide-react";

const REQUIRED_INSTRUCTIONS = [
  "১৭-ডিজিট অনলাইন জন্ম নিবন্ধন সনদ বাধ্যতামূলক।",
  "শিক্ষার্থীর সদ্য তোলা ২ কপি পাসপোর্ট সাইজ রঙিন ছবি।",
  "পিতা/অভিভাবকের জাতীয় পরিচয়পত্র (NID) কপি।",
  "পূর্ববর্তী মাদ্রাসার ছাড়পত্র ও নম্বরপত্র (প্রযোজ্য ক্ষেত্রে)।",
  "ভর্তি পরীক্ষা ও মৌখিক সাক্ষাৎকারে অংশগ্রহণ বাধ্যতামূলক।",
];

export function AdmissionSidebar() {
  return (
    <aside aria-label="Admission help and offline form" className="space-y-6">
      {/* Card 1: Offline Admission Form Download */}
      <div className="rounded-xl border border-[#E5E7EB] border-t-4 border-t-[#C59B38] bg-[#FFFFFF] p-6 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-base sm:text-lg font-bold text-[#1F2937]">
            অফলাইন ভর্তি আবেদন{" "}
            <span className="font-ui text-sm font-semibold text-[#4B5563]">
              (Offline Form)
            </span>
          </h2>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF8E8] text-[#C59B38]">
            <Download className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>

        <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-[#4B5563]">
          অনলাইনে আবেদন করতে কোনো সমস্যা হলে অফলাইন ভর্তি ফরম ডাউনলোড করে
          মাদ্রাসার অফিসে সরাসরি জমা দিতে পারেন।
        </p>

        <a
          href="/api/admission/offline-form"
          download
          className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#C59B38] hover:bg-[#B0882C] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4631]"
        >
          <span>অফলাইন ভর্তি ফর্ম ডাউনলোড (PDF)</span>
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        </a>
      </div>

      {/* Card 2: Required Instructions */}
      <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-6 shadow-sm">
        <h2 className="text-base sm:text-lg font-bold text-[#1F2937] pb-3 border-b border-[#E5E7EB]">
          ভর্তির প্রয়োজনীয় নির্দেশনাবলী
        </h2>
        <ul className="mt-4 space-y-3 text-xs sm:text-[13px] leading-relaxed text-[#1F2937]">
          {REQUIRED_INSTRUCTIONS.map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-[#0B4631] mt-0.5"
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Card 3: Admission Helpline */}
      <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-6 shadow-sm">
        <h2 className="text-base sm:text-lg font-bold text-[#1F2937] pb-3 border-b border-[#E5E7EB]">
          ভর্তি হেল্পলাইন ও সহায়তা
        </h2>
        <ul className="mt-4 space-y-3 text-xs sm:text-[13px] text-[#1F2937]">
          <li className="flex items-start gap-2.5">
            <Phone className="h-4 w-4 shrink-0 text-[#0B4631] mt-0.5" aria-hidden="true" />
            <div>
              <span className="font-semibold">হেল্পলাইন: </span>
              <a
                href="tel:+8801712345678"
                className="font-ui hover:text-[#0B4631] transition-colors"
              >
                +880 1712-345678
              </a>
              ,{" "}
              <a
                href="tel:+8801712345679"
                className="font-ui hover:text-[#0B4631] transition-colors"
              >
                +880 1712-345679
              </a>
            </div>
          </li>
          <li className="flex items-start gap-2.5">
            <Mail className="h-4 w-4 shrink-0 text-[#0B4631] mt-0.5" aria-hidden="true" />
            <div>
              <span className="font-semibold">ইমেইল: </span>
              <a
                href="mailto:admission@jamiamadrasa.edu.bd"
                className="font-ui hover:text-[#0B4631] transition-colors"
              >
                admission@jamiamadrasa.edu.bd
              </a>
            </div>
          </li>
          <li className="flex items-start gap-2.5">
            <Clock className="h-4 w-4 shrink-0 text-[#0B4631] mt-0.5" aria-hidden="true" />
            <div>
              <span className="font-semibold">সময়: </span>
              <span>শনি–বৃহস্পতি (সকাল ৮:০০ – বিকাল ৫:০০)</span>
            </div>
          </li>
        </ul>
      </div>
    </aside>
  );
}
