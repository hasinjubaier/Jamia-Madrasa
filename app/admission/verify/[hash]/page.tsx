import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";
import prisma from "@/lib/prisma";
import { PageBanner } from "@/components/layout/PageBanner";
import { formatVerificationCode } from "@/lib/crypto";

const VERIFY_TITLE =
  "প্রবেশপত্র যাচাই | Candidate QR Verification — জামিয়া মাদ্রাসা";
const VERIFY_DESCRIPTION =
  "জামিয়া মাদ্রাসার ভর্তি পরীক্ষার প্রবেশপত্র ও পরীক্ষার্থীর তথ্য অনলাইন QR যাচাইকরণ।";

export const metadata: Metadata = {
  title: {
    absolute: VERIFY_TITLE,
  },
  description: VERIFY_DESCRIPTION,
};

const STATUS_LABELS: Record<string, { bn: string; en: string; tone: string }> = {
  PENDING_EXAM: {
    bn: "পরীক্ষার্থী (ভর্তি পরীক্ষার অপেক্ষায়)",
    en: "VERIFIED CANDIDATE (PENDING EXAM)",
    tone: "bg-[#EAF4EF] text-[#0B4631] border-[#0B4631]/25",
  },
  ADMITTED: {
    bn: "ভর্তি অনুমোদিত (Admitted)",
    en: "ADMITTED",
    tone: "bg-[#EAF4EF] text-[#0B4631] border-[#0B4631]/25",
  },
  REJECTED: {
    bn: "অননুমোদিত",
    en: "NOT APPROVED",
    tone: "bg-red-50 text-red-800 border-red-200",
  },
};

export default async function VerifyCandidatePage({
  params,
}: {
  params: Promise<{ hash: string }>;
}) {
  const { hash } = await params;
  const cleanHash = decodeURIComponent(hash).trim();

  let candidate: {
    rollNumber: string;
    hijriSession: string;
    studentNameBn: string;
    studentNameEn: string;
    status: string;
    verificationHash: string;
    department: {
      nameBn: string;
      nameEn: string;
    };
  } | null = null;

  let dbError = false;

  try {
    candidate = await prisma.admissionApplication.findUnique({
      where: { verificationHash: cleanHash },
      // Strict Minor-PII Guard: expose ZERO Birth Reg/NID, DOB, or Guardian Phone
      select: {
        rollNumber: true,
        hijriSession: true,
        studentNameBn: true,
        studentNameEn: true,
        status: true,
        verificationHash: true,
        department: {
          select: {
            nameBn: true,
            nameEn: true,
          },
        },
      },
    });
  } catch (err) {
    console.error("QR verification lookup failed:", err);
    dbError = true;
  }

  return (
    <div className="bg-[#F8F7F2]">
      <PageBanner
        compact
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Admission", href: "/admission" },
          { label: "QR Verification" },
        ]}
        titleEn="Admission QR Verification"
        subtitleBn="প্রবেশপত্র ও পরীক্ষার্থী অনলাইন যাচাইকরণ"
      />

      <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        {candidate ? (
          <div className="rounded-2xl border border-[#E5E7EB] border-t-4 border-t-[#0B4631] bg-white p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-3 border-b border-[#E5E7EB] pb-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EAF4EF] text-[#0B4631]">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#0B4631]">
                  ভেরিফায়েড পরীক্ষার্থী •{" "}
                  <span className="font-ui">Verified Candidate</span>
                </h2>
                <p className="font-ui text-xs text-[#4B5563]">
                  Verification Code: {formatVerificationCode(candidate.verificationHash)}
                </p>
              </div>
            </div>

            <dl className="mt-5 divide-y divide-[#E5E7EB] text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-[#4B5563]">রোল নম্বর / Roll No</dt>
                <dd className="rounded-md bg-[#0B4631] px-3 py-1 font-ui text-xs font-bold text-white">
                  {candidate.rollNumber}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-[#4B5563]">শিক্ষার্থীর নাম / Student Name</dt>
                <dd className="font-bold text-[#1F2937] text-right">
                  {candidate.studentNameBn} ({candidate.studentNameEn})
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-[#4B5563]">বিভাগ / Department</dt>
                <dd className="font-semibold text-[#0B4631] text-right">
                  {candidate.department.nameBn} ({candidate.department.nameEn})
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-[#4B5563]">শিক্ষাবর্ষ / Session</dt>
                <dd className="font-medium text-[#1F2937]">
                  {candidate.hijriSession}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-[#4B5563]">অবস্থা / Status</dt>
                <dd>
                  <span
                    className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold ${
                      (STATUS_LABELS[candidate.status] ?? STATUS_LABELS.PENDING_EXAM).tone
                    }`}
                  >
                    {(STATUS_LABELS[candidate.status] ?? STATUS_LABELS.PENDING_EXAM).bn}
                  </span>
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex items-start gap-2 rounded-lg bg-[#FDF8E8] border border-[#C59B38]/30 p-3 text-xs text-[#8A691B]">
              <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                শিক্ষার্থীর গোপনীয়তা রক্ষার্থে জন্ম নিবন্ধন ও অভিভাবকের মোবাইল নম্বর
                সর্বসাধারণের যাচাই পাতায় গোপন রাখা হয়েছে।
              </span>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <Link
                href={`/admission/admit-card/${encodeURIComponent(candidate.rollNumber)}`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B4631] hover:bg-[#073323] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors"
              >
                <span>প্রবেশপত্র দেখুন (View Admit Card)</span>
              </Link>
              <Link
                href="/admission"
                className="inline-flex min-h-[44px] items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0B4631] hover:underline"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>ভর্তি পাতায় ফিরে যান</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-serif text-2xl font-bold text-[#1F2937]">
              {dbError
                ? "Verification Temporarily Unavailable"
                : "Invalid Verification Hash"}
            </h2>
            <p className="mt-2 text-sm text-[#4B5563]">
              {dbError
                ? "ডাটাবেস সংযোগে সাময়িক সমস্যা হচ্ছে। অনুগ্রহ করে কিছুক্ষণ পর পুনরায় যাচাই করুন।"
                : "প্রদত্ত QR ভেরিফিকেশন কোডটি সঠিক নয় বা এই নামে কোনো নিবন্ধিত প্রবেশপত্র পাওয়া যায়নি।"}
            </p>
            <div className="mt-6 flex justify-center">
              <Link
                href="/admission"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B4631] hover:bg-[#073323] px-5 py-2.5 text-sm font-semibold text-white transition-colors"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>ভর্তি ফরমে যান</span>
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
