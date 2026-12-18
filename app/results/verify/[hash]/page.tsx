import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Download,
  ShieldCheck,
} from "lucide-react";
import prisma from "@/lib/prisma";
import { PageBanner } from "@/components/layout/PageBanner";
import { formatVerificationCode } from "@/lib/crypto";
import { getBilingualHijriDate, toBanglaDigits } from "@/lib/hijri";
import {
  aggregateMarksheet,
  formatMeritOrdinalBn,
  formatMeritOrdinalEn,
  type SubjectScoreInput,
} from "@/lib/results/grading";
import { validateVerificationHash } from "@/lib/validation/results";

const VERIFY_TITLE =
  "ডিজিটাল মার্কশিট যাচাই | Marksheet QR Verification — জামিয়া মাদ্রাসা";
const VERIFY_DESC =
  "জামিয়া মাদ্রাসার বার্ষিক ও সাময়িক পরীক্ষার অফিশিয়াল ডিজিটাল মার্কশিট ও ফলাফল অনলাইন QR যাচাইকরণ।";

export const metadata: Metadata = {
  title: {
    absolute: VERIFY_TITLE,
  },
  description: VERIFY_DESC,
};

function parseScores(raw: unknown): SubjectScoreInput[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const rec = (item ?? {}) as Record<string, unknown>;
    return {
      subject: String(rec.subject ?? "Subject"),
      obtained: Number(rec.obtained ?? 0),
      max: Number(rec.max ?? 100),
    };
  });
}

export default async function VerifyMarksheetPage({
  params,
}: {
  params: Promise<{ hash: string }>;
}) {
  const { hash } = await params;
  const cleanHash = validateVerificationHash(decodeURIComponent(hash));

  let record: {
    hijriYear: string;
    examTerm: string;
    subjectScores: unknown;
    meritPosition: number | null;
    verificationHash: string;
    publishedAt: Date;
    student: {
      rollNumber: string;
      nameBn: string;
      nameEn: string;
      department: {
        nameBn: string;
        nameEn: string;
      };
    };
  } | null = null;

  let dbError = false;

  if (cleanHash) {
    try {
      record = await prisma.examResult.findUnique({
        where: { verificationHash: cleanHash },
        // Strict minor-PII & guardian privacy guard: ZERO guardian/phone/NID fields selected
        select: {
          hijriYear: true,
          examTerm: true,
          subjectScores: true,
          meritPosition: true,
          verificationHash: true,
          publishedAt: true,
          student: {
            select: {
              rollNumber: true,
              nameBn: true,
              nameEn: true,
              department: {
                select: {
                  nameBn: true,
                  nameEn: true,
                },
              },
            },
          },
        },
      });
    } catch (err) {
      console.error("Marksheet QR verification error:", err);
      dbError = true;
    }
  }

  const aggregated = record
    ? aggregateMarksheet(parseScores(record.subjectScores))
    : null;
  const publishedHijri = record
    ? getBilingualHijriDate(record.publishedAt)
    : null;

  return (
    <div className="bg-[#F8F7F2]">
      <PageBanner
        compact
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Results", href: "/results" },
          { label: "QR Verification" },
        ]}
        titleEn="Official Marksheet Verification"
        subtitleBn="ডিজিটাল মার্কশিট অনলাইন QR যাচাইকরণ"
      />

      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        {record && aggregated ? (
          <div className="rounded-2xl border border-[#E5E7EB] border-t-4 border-t-[#0B4631] bg-white p-6 sm:p-8 shadow-sm">
            {/* Verified Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EAF4EF] text-[#0B4631]">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-[#0B4631]">
                    ভেরিফায়েড ডিজিটাল মার্কশিট •{" "}
                    <span className="font-ui text-base">
                      Verified Official Marksheet
                    </span>
                  </h2>
                  <p className="font-ui text-xs text-[#4B5563]">
                    Verification Code:{" "}
                    {formatVerificationCode(record.verificationHash)}
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF4EF] px-3 py-1 text-xs font-bold text-[#0B4631]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>বৈধ ও স্বাক্ষরিত • AUTHENTIC</span>
              </span>
            </div>

            {/* Candidate Summary (Strictly Zero PII) */}
            <dl className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-[#E5E7EB] bg-[#F8F7F2] p-4 sm:grid-cols-2 text-xs sm:text-sm">
              <div>
                <dt className="text-[#4B5563]">শিক্ষার্থীর নাম / Student Name</dt>
                <dd className="mt-0.5 font-bold text-[#1F2937]">
                  {record.student.nameBn}{" "}
                  <span className="font-ui font-medium text-[#4B5563]">
                    ({record.student.nameEn})
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-[#4B5563]">রোল নম্বর / Roll Number</dt>
                <dd className="mt-0.5 font-ui font-bold text-[#0B4631]">
                  {record.student.rollNumber}
                </dd>
              </div>
              <div>
                <dt className="text-[#4B5563]">বিভাগ / Department</dt>
                <dd className="mt-0.5 font-semibold text-[#1F2937]">
                  {record.student.department.nameBn} (
                  <span className="font-ui">{record.student.department.nameEn}</span>
                  )
                </dd>
              </div>
              <div>
                <dt className="text-[#4B5563]">পরীক্ষা ও শিক্ষাবর্ষ</dt>
                <dd className="mt-0.5 font-semibold text-[#1F2937]">
                  {record.examTerm} •{" "}
                  <span className="font-ui">{record.hijriYear}</span>
                </dd>
              </div>
              <div>
                <dt className="text-[#4B5563]">মোট নম্বর ও গ্রেড</dt>
                <dd className="mt-0.5 font-bold text-[#0B4631]">
                  {toBanglaDigits(aggregated.totalObtained)}/
                  {toBanglaDigits(aggregated.totalMax)} ({aggregated.percentage}%
                  ) — {aggregated.overallGrade.fullLabelBn}
                </dd>
              </div>
              <div>
                <dt className="text-[#4B5563]">মেধা স্থান / Merit Position</dt>
                <dd className="mt-0.5 inline-flex items-center gap-1 font-bold text-[#8A691B]">
                  <Award className="h-4 w-4 text-[#C59B38]" aria-hidden="true" />
                  <span>
                    {formatMeritOrdinalBn(record.meritPosition)} (
                    <span className="font-ui">
                      {formatMeritOrdinalEn(record.meritPosition)}
                    </span>
                    )
                  </span>
                </dd>
              </div>
              {publishedHijri && (
                <div className="sm:col-span-2">
                  <dt className="text-[#4B5563]">প্রকাশের তারিখ / Published</dt>
                  <dd className="mt-0.5 text-xs font-medium text-[#1F2937]">
                    {publishedHijri.hijriBn} • {publishedHijri.gregorianBn} (
                    <span className="font-ui">{publishedHijri.gregorianEn}</span>)
                  </dd>
                </div>
              )}
            </dl>

            {/* Subject Breakdown */}
            <div className="mt-5 overflow-x-auto rounded-xl border border-[#E5E7EB]">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#EAF4EF] text-[#0B4631]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">বিষয়</th>
                    <th className="px-3 py-2.5 text-center font-semibold">
                      পূর্ণ নম্বর
                    </th>
                    <th className="px-3 py-2.5 text-center font-semibold">
                      প্রাপ্ত নম্বর
                    </th>
                    <th className="px-4 py-2.5 text-right font-semibold">
                      গ্রেড
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] bg-white">
                  {aggregated.subjects.map((subj, idx) => (
                    <tr key={`${subj.subject}-${idx}`}>
                      <td className="px-4 py-2.5 font-medium text-[#1F2937]">
                        {subj.subject}
                      </td>
                      <td className="px-3 py-2.5 text-center text-[#4B5563]">
                        {toBanglaDigits(subj.max)}
                      </td>
                      <td className="px-3 py-2.5 text-center font-bold text-[#1F2937]">
                        {toBanglaDigits(subj.obtained)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-[#0B4631]">
                        {subj.grade.fullLabelBn}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <Link
                href={`/results?roll=${encodeURIComponent(record.student.rollNumber)}`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#0B4631] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0B4631] transition-colors hover:bg-[#EAF4EF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>অভিভাবক পোর্টালে ফিরুন</span>
              </Link>

              <a
                href={`/api/results/marksheet/${record.verificationHash}/pdf`}
                download
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B4631] px-5 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#073323] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>ভেরিফায়েড মার্কশিট ডাউনলোড (PDF)</span>
              </a>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#E5E7EB] border-t-4 border-t-[#C59B38] bg-white p-7 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FDF8E8] text-[#B0882C]">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-3 text-lg sm:text-xl font-bold text-[#1F2937]">
              {dbError
                ? "ডাটাবেস সংযোগ সাময়িকভাবে বিচ্ছিন্ন • Service Unavailable"
                : "অবৈধ বা যাচাইকৃত নয় এমন মার্কশিট • Invalid / Unverified Marksheet"}
            </h2>
            <p className="mt-2 text-sm text-[#4B5563]">
              {dbError
                ? "অনুগ্রহ করে কিছুক্ষণ পর পুনরায় যাচাই করুন।"
                : "প্রদত্ত QR কোড বা ভেরিফিকেশন হ্যাশটি আমাদের নথিভুক্ত রেকর্ডের সাথে মেলেনি অথবা পরিবর্তিত হয়েছে।"}
            </p>
            <div className="mt-6 flex justify-center">
              <Link
                href="/results"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B4631] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#073323] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>ফলাফল পোর্টালে ফিরে যান</span>
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
