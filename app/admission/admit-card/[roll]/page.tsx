import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Download,
} from "lucide-react";
import prisma from "@/lib/prisma";
import { AdmitCardView } from "@/components/admission/AdmitCardView";
import { PrintAdmitCardButton } from "@/components/admission/PrintAdmitCardButton";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ roll: string }>;
}): Promise<Metadata> {
  const { roll } = await params;
  const decoded = decodeURIComponent(roll).trim().toUpperCase();
  return {
    title: {
      absolute: `প্রবেশপত্র (${decoded}) | Admit Card — জামিয়া মাদ্রাসা`,
    },
    description: `জামিয়া মাদ্রাসার ভর্তি পরীক্ষার যাচাইকৃত প্রবেশপত্র (রোল নম্বর: ${decoded})।`,
  };
}

export default async function AdmitCardPage({
  params,
}: {
  params: Promise<{ roll: string }>;
}) {
  const { roll } = await params;
  const normalizedRoll = decodeURIComponent(roll).trim().toUpperCase();

  let application: {
    rollNumber: string;
    hijriSession: string;
    studentNameBn: string;
    studentNameEn: string;
    guardianName: string;
    residentialType: "ABASHIK_BOARDING" | "ONABASHIK_DAY";
    photoUrl: string | null;
    verificationHash: string;
    department: {
      nameBn: string;
      nameEn: string;
    };
  } | null = null;

  let dbError = false;

  try {
    application = await prisma.admissionApplication.findUnique({
      where: { rollNumber: normalizedRoll },
      // Strict Minor-PII Guard: never query or return birthRegOrNidEnc or guardianPhone
      select: {
        rollNumber: true,
        hijriSession: true,
        studentNameBn: true,
        studentNameEn: true,
        guardianName: true,
        residentialType: true,
        photoUrl: true,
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
    console.error("Failed to fetch admit card:", err);
    dbError = true;
  }

  if (!application) {
    return (
      <div className="bg-[#F8F7F2] py-16 px-4">
        <div className="mx-auto max-w-xl rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FDF8E8] text-[#B0882C]">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-serif text-2xl font-bold text-[#1F2937]">
            {dbError
              ? "Service Temporarily Unavailable"
              : "Admit Card Not Found"}
          </h1>
          <p className="mt-2 text-sm text-[#4B5563]">
            {dbError
              ? "ডাটাবেস সংযোগে সাময়িক সমস্যা হচ্ছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।"
              : `রোল নম্বর "${normalizedRoll}"-এর কোনো ভর্তি আবেদন পাওয়া যায়নি।`}
          </p>
          <div className="mt-6 flex justify-center">
            <Link
              href="/admission"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B4631] hover:bg-[#073323] px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>ভর্তি ফরমে ফিরে যান (Back to Admission)</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const hdrs = await headers();
  const host = hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") ?? "http";
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (host ? `${proto}://${host}` : "http://localhost:3000");

  const verifyUrl = `${baseUrl}/admission/verify/${application.verificationHash}`;

  return (
    <div className="bg-[#F8F7F2] py-8 sm:py-10 px-4 sm:px-6 lg:px-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-[820px]">
        {/* Top Breadcrumb & Heading (Hidden on Print) */}
        <div className="print:hidden mb-6">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 font-ui text-xs text-[#4B5563]"
          >
            <Link href="/" className="hover:text-[#0B4631]">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-[#C59B38]" aria-hidden="true" />
            <Link href="/admission" className="hover:text-[#0B4631]">
              Admission
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-[#C59B38]" aria-hidden="true" />
            <span className="font-semibold text-[#0B4631]">Admit Card</span>
          </nav>

          <h1 className="mt-3 font-serif text-2xl sm:text-3xl font-bold text-[#1F2937]">
            Admission Admit Card &amp; Confirmation
          </h1>
          <p className="mt-1 text-sm sm:text-base font-medium text-[#4B5563]">
            ভর্তি পরীক্ষার প্রবেশপত্র ও নিশ্চিতকরণ
          </p>

          {/* Calm Emerald Success & Action Bar */}
          <div className="mt-5 flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-[#0B4631]/20 bg-[#EAF4EF] p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0B4631] text-white mt-0.5">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#0B4631]">
                  ভর্তি আবেদন সফলভাবে গৃহীত হয়েছে! •{" "}
                  <span className="font-ui">Application Submitted Successfully</span>
                </p>
                <p className="mt-0.5 text-xs text-[#073323]/85">
                  আপনার প্রবেশপত্রটি প্রস্তুত করা হয়েছে। ডাউনলোড বা প্রিন্ট করে পরীক্ষা কেন্দ্রে সাথে আনুন।
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={`/api/admission/admit-card/${encodeURIComponent(application.rollNumber)}/pdf`}
                download
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0B4631] hover:bg-[#073323] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>প্রবেশপত্র ডাউনলোড (PDF)</span>
              </a>
              <PrintAdmitCardButton />
            </div>
          </div>
        </div>

        {/* Printable A4 Admit Card */}
        <AdmitCardView
          data={{
            rollNumber: application.rollNumber,
            hijriSession: application.hijriSession,
            studentNameBn: application.studentNameBn,
            studentNameEn: application.studentNameEn,
            guardianName: application.guardianName,
            departmentNameBn: application.department.nameBn,
            departmentNameEn: application.department.nameEn,
            residentialType: application.residentialType,
            photoUrl: application.photoUrl,
            verificationHash: application.verificationHash,
            verifyUrl,
          }}
        />
      </div>
    </div>
  );
}
