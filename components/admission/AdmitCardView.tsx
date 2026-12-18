import React from "react";
import QRCode from "qrcode";
import { CheckCircle2 } from "lucide-react";
import { MadrasaLogo } from "@/components/brand/MadrasaLogo";
import { formatVerificationCode } from "@/lib/crypto";

export interface AdmitCardData {
  rollNumber: string;
  hijriSession: string;
  studentNameBn: string;
  studentNameEn: string;
  guardianName: string;
  departmentNameBn: string;
  departmentNameEn: string;
  residentialType: "ABASHIK_BOARDING" | "ONABASHIK_DAY";
  photoUrl?: string | null;
  verificationHash: string;
  verifyUrl: string;
}

function ScannableQrSvg({ value }: { value: string }) {
  const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
  const size = qr.modules.size;
  const cells: React.ReactNode[] = [];

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (qr.modules.get(row, col)) {
        cells.push(
          <rect
            key={`${row}-${col}`}
            x={col}
            y={row}
            width={1}
            height={1}
            fill="#0B4631"
          />
        );
      }
    }
  }

  return (
    <svg
      viewBox={`-2 -2 ${size + 4} ${size + 4}`}
      role="img"
      aria-label={`QR verification code for ${value}`}
      className="h-24 w-24 rounded-md border border-[#E5E7EB] bg-white p-1 shrink-0"
    >
      <rect x={-2} y={-2} width={size + 4} height={size + 4} fill="#FFFFFF" />
      {cells}
    </svg>
  );
}

function OfficialNazimSeal() {
  return (
    <svg
      viewBox="0 0 130 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Official seal of Nazim-e-Talimat, Jamia Madrasa"
      className="h-20 w-28 sm:h-24 sm:w-32 shrink-0"
    >
      {/* Circular Official Stamp */}
      <circle
        cx="52"
        cy="44"
        r="36"
        stroke="#1E3A8A"
        strokeOpacity="0.72"
        strokeWidth="1.6"
        strokeDasharray="3 2"
      />
      <circle
        cx="52"
        cy="44"
        r="29"
        stroke="#0B4631"
        strokeOpacity="0.75"
        strokeWidth="1.1"
      />
      <text
        x="52"
        y="36"
        textAnchor="middle"
        fill="#0B4631"
        fontSize="7.2"
        fontWeight="700"
      >
        জামিয়া মাদ্রাসা
      </text>
      <text
        x="52"
        y="47"
        textAnchor="middle"
        fill="#1E3A8A"
        fontSize="6.5"
        fontWeight="700"
      >
        NAZIM-E-TALIMAT
      </text>
      <text
        x="52"
        y="57"
        textAnchor="middle"
        fill="#0B4631"
        fontSize="6.2"
        fontWeight="600"
      >
        VERIFIED • ১৪৪৮
      </text>
      {/* Calligraphic Signature Stroke */}
      <path
        d="M54 50C66 36 74 48 84 42C92 38 102 45 114 40"
        stroke="#1E3A8A"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <line
        x1="12"
        y1="76"
        x2="122"
        y2="76"
        stroke="#4B5563"
        strokeWidth="0.9"
      />
      <text
        x="67"
        y="88"
        textAnchor="middle"
        fill="#1F2937"
        fontSize="8.5"
        fontWeight="600"
      >
        নাযেমে তালীমাত — জামিয়া মাদ্রাসা
      </text>
    </svg>
  );
}

function CornerOrnament({ className = "" }: { className?: string }) {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`text-[#C59B38] ${className}`}
    >
      <path
        d="M2 2H26V6H6V26H2V2Z"
        fill="currentColor"
        fillOpacity="0.22"
      />
      <path
        d="M2 2H18M2 2V18M8 8L14 14"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function AdmitCardView({ data }: { data: AdmitCardData }) {
  const shortCode = formatVerificationCode(data.verificationHash);
  const residentialText =
    data.residentialType === "ABASHIK_BOARDING"
      ? "আবাসিক (Boarding / Residential)"
      : "অনাবাসিক (Day Scholar)";

  return (
    <article
      aria-label="Official Admission Admit Card"
      className="mx-auto max-w-[820px] rounded-xl bg-white p-2 sm:p-3 shadow-md print:shadow-none print:max-w-none print:p-0"
    >
      {/* Double Emerald & Gold Official Frame */}
      <div className="relative border-2 border-[#0B4631] p-1.5 sm:p-2">
        <div className="relative border border-[#C59B38] bg-white px-4 py-5 sm:px-8 sm:py-7">
          {/* Corner Islamic Ornaments */}
          <CornerOrnament className="absolute left-1 top-1" />
          <CornerOrnament className="absolute right-1 top-1 rotate-90" />
          <CornerOrnament className="absolute right-1 bottom-1 rotate-180" />
          <CornerOrnament className="absolute left-1 bottom-1 -rotate-90" />

          {/* Header */}
          <div className="text-center border-b border-[#E5E7EB] pb-5">
            <div className="flex justify-center">
              <MadrasaLogo variant="light" />
            </div>
            <p className="mt-2.5 text-xs font-medium text-[#4B5563]">
              শাওয়াল ১৪৪৮ হিজরি শিক্ষাবর্ষ •{" "}
              <span className="font-ui">Academic Session: Shawwal 1448 AH</span>
            </p>
            <div className="mt-2.5 inline-flex items-center rounded-full bg-[#0B4631] px-5 py-1.5 text-xs sm:text-sm font-bold text-[#FDF8E8] tracking-wide">
              ভর্তি পরীক্ষার প্রবেশপত্র •{" "}
              <span className="font-ui ml-1">ADMISSION ADMIT CARD</span>
            </div>
            <p className="mt-1.5 font-ui text-[11px] font-semibold tracking-wider text-[#0B4631] uppercase">
              VERIFIED CANDIDATE • পরীক্ষার্থী প্রবেশপত্র
            </p>
          </div>

          {/* Candidate Info + Top-Right Photo */}
          <div className="mt-6 flex flex-col-reverse sm:flex-row items-start justify-between gap-6">
            {/* Two-Column Candidate Details Table (Zero Minor PII) */}
            <dl className="w-full flex-1 divide-y divide-[#E5E7EB] text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 py-2.5 items-center">
                <dt className="sm:col-span-5 font-medium text-[#4B5563]">
                  রোল নম্বর / <span className="font-ui">Roll No</span>
                </dt>
                <dd className="sm:col-span-7">
                  <span className="inline-flex items-center rounded-md bg-[#0B4631] px-3 py-1 font-ui text-xs sm:text-sm font-bold text-white tracking-wider">
                    {data.rollNumber}
                  </span>
                </dd>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 py-2.5">
                <dt className="sm:col-span-5 font-medium text-[#4B5563]">
                  শিক্ষার্থীর নাম / <span className="font-ui">Student Name</span>
                </dt>
                <dd className="sm:col-span-7 font-bold text-[#1F2937]">
                  {data.studentNameBn}{" "}
                  <span className="font-ui font-semibold text-[#4B5563]">
                    ({data.studentNameEn})
                  </span>
                </dd>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 py-2.5">
                <dt className="sm:col-span-5 font-medium text-[#4B5563]">
                  অভিভাবকের নাম / <span className="font-ui">Guardian&apos;s Name</span>
                </dt>
                <dd className="sm:col-span-7 font-semibold text-[#1F2937]">
                  {data.guardianName}
                </dd>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 py-2.5">
                <dt className="sm:col-span-5 font-medium text-[#4B5563]">
                  বিভাগ / <span className="font-ui">Department</span>
                </dt>
                <dd className="sm:col-span-7 font-semibold text-[#0B4631]">
                  {data.departmentNameBn}{" "}
                  <span className="font-ui text-xs text-[#4B5563]">
                    ({data.departmentNameEn})
                  </span>
                </dd>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 py-2.5">
                <dt className="sm:col-span-5 font-medium text-[#4B5563]">
                  আবাসন / <span className="font-ui">Residential Type</span>
                </dt>
                <dd className="sm:col-span-7 font-medium text-[#1F2937]">
                  {residentialText}
                </dd>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 py-2.5">
                <dt className="sm:col-span-5 font-medium text-[#4B5563]">
                  পরীক্ষার তারিখ ও সময় / <span className="font-ui">Exam Date</span>
                </dt>
                <dd className="sm:col-span-7 font-medium text-[#1F2937]">
                  ১৫ শাওয়াল ১৪৪৮ হিজরি, সকাল ৮:৩০ মিনিট{" "}
                  <span className="font-ui text-xs text-[#4B5563]">
                    (15 Shawwal 1448 AH, 8:30 AM)
                  </span>
                </dd>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 py-2.5">
                <dt className="sm:col-span-5 font-medium text-[#4B5563]">
                  পরীক্ষার কেন্দ্র / <span className="font-ui">Exam Venue</span>
                </dt>
                <dd className="sm:col-span-7 font-medium text-[#1F2937]">
                  জামিয়া মাদ্রাসা প্রধান ক্যাম্পাস, হাটহাজারী, চট্টগ্রাম{" "}
                  <span className="font-ui text-xs text-[#4B5563]">
                    (Main Campus, Hathazari)
                  </span>
                </dd>
              </div>
            </dl>

            {/* Top-Right Framed Student Photo */}
            <div className="shrink-0 self-center sm:self-start flex flex-col items-center">
              <div className="h-32 w-26 overflow-hidden rounded-lg border-2 border-[#0B4631]/40 bg-[#F8F7F2] flex items-center justify-center">
                {data.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={data.photoUrl}
                    alt={`${data.studentNameEn} passport photo`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <svg
                    viewBox="0 0 80 96"
                    fill="none"
                    aria-hidden="true"
                    className="h-20 w-20 text-[#0B4631]/40"
                  >
                    <circle cx="40" cy="34" r="14" fill="currentColor" />
                    <path
                      d="M16 82C18 64 27 56 40 56C53 56 62 64 64 82H16Z"
                      fill="currentColor"
                    />
                  </svg>
                )}
              </div>
              <span className="mt-1.5 text-[11px] font-medium text-[#4B5563] text-center leading-tight">
                পরীক্ষার্থীর ছবি
                <span className="block font-ui text-[10px]">Student Photo</span>
              </span>
            </div>
          </div>

          {/* Bottom Verification Strip: QR + Verification Code + Official Seal */}
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-5 rounded-xl border border-[#E5E7EB] bg-[#F8F7F2] px-4 py-4">
            <div className="flex items-center gap-3.5">
              <ScannableQrSvg value={data.verifyUrl} />
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF4EF] border border-[#0B4631]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#0B4631]">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  <span>QR যাচাইকৃত</span>
                </span>
                <p className="mt-1 font-ui text-xs text-[#4B5563]">
                  Scan to Verify Candidate
                </p>
              </div>
            </div>

            <div className="text-center sm:text-left">
              <p className="text-xs text-[#4B5563]">
                ভেরিফিকেশন কোড:{" "}
                <span className="font-ui font-bold text-[#1F2937]">
                  {shortCode}
                </span>
              </p>
              <p className="mt-1 font-ui text-xs font-bold text-[#0B4631]">
                Status: VERIFIED • বৈধ
              </p>
            </div>

            <OfficialNazimSeal />
          </div>

          {/* Candidate Instructions Footer */}
          <div className="mt-5 border-t border-[#E5E7EB] pt-4 text-xs text-[#4B5563]">
            <h3 className="font-bold text-[#1F2937] mb-1.5">
              জরুরি নির্দেশনাবলী (Important Instructions)
            </h3>
            <ol className="space-y-1 list-decimal list-inside">
              <li>
                পরীক্ষা শুরুর ৩০ মিনিট পূর্বে কেন্দ্রে উপস্থিত হতে হবে।{" "}
                <span className="font-ui">(Report 30 mins before exam)</span>
              </li>
              <li>
                প্রবেশপত্রের মূল প্রিন্ট কপি অবশ্যই সাথে আনতে হবে।{" "}
                <span className="font-ui">(Bring printed admit card)</span>
              </li>
              <li>
                কোনো প্রকার ইলেকট্রনিক ডিভাইস গ্রহণযোগ্য নয়।{" "}
                <span className="font-ui">(No electronic devices allowed)</span>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </article>
  );
}
