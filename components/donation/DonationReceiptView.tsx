import React from "react";
import QRCode from "qrcode";
import { CheckCircle2 } from "lucide-react";
import { MadrasaLogo } from "@/components/brand/MadrasaLogo";
import { formatVerificationCode } from "@/lib/crypto";
import {
  amountToWordsBdt,
  formatBdtNumberBn,
  formatBdtNumberEn,
} from "@/lib/zakat";
import {
  getChannelMeta,
  getFundMeta,
  maskPhonePublic,
} from "@/lib/validation/donation";

export interface DonationReceiptData {
  receiptNo: string;
  gatewayTrxId: string;
  donorName: string;
  donorPhone: string;
  fundType: string;
  channel: string;
  amountBdt: number;
  smsReceiptSent: boolean;
  verificationHash: string;
  verifyUrl: string;
  dateLabelBn: string;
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

function AccountsOfficialSeal() {
  return (
    <svg
      viewBox="0 0 130 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Official seal of Accounts Department, Jamia Madrasa"
      className="h-20 w-28 sm:h-24 sm:w-32 shrink-0"
    >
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
        হিসাব বিভাগ
      </text>
      <text
        x="52"
        y="47"
        textAnchor="middle"
        fill="#1E3A8A"
        fontSize="6.5"
        fontWeight="700"
      >
        ACCOUNTS DEPT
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
        হিসাব বিভাগ — জামিয়া মাদ্রাসা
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
      <path d="M2 2H26V6H6V26H2V2Z" fill="currentColor" fillOpacity="0.22" />
      <path
        d="M2 2H18M2 2V18M8 8L14 14"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function DonationReceiptView({ data }: { data: DonationReceiptData }) {
  const fundMeta = getFundMeta(data.fundType);
  const channelMeta = getChannelMeta(data.channel);
  const words = amountToWordsBdt(data.amountBdt);
  const shortCode = formatVerificationCode(data.verificationHash);
  const maskedPhone = maskPhonePublic(data.donorPhone);

  return (
    <article
      aria-label="Official Verified Donation Receipt"
      className="mx-auto max-w-[820px] rounded-xl bg-white p-2 sm:p-3 shadow-md print:shadow-none print:max-w-none print:p-0"
    >
      {/* Double Emerald & Gold Official Frame */}
      <div className="relative border-2 border-[#0B4631] p-1.5 sm:p-2">
        <div className="relative border border-[#C59B38] bg-white px-4 py-5 sm:px-8 sm:py-7">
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
              লিল্লাহ বোর্ডিং ও যাকাত অনুদানের রসিদ •{" "}
              <span className="font-ui ml-1">OFFICIAL DONATION RECEIPT</span>
            </div>
            <p className="mt-1.5 font-ui text-[11px] font-semibold tracking-wider text-[#0B4631] uppercase">
              SHARIAH-COMPLIANT DONATION RECEIPT • শরিয়াহসম্মত অনুদান রসিদ
            </p>
          </div>

          {/* Prominent Gold Amount Banner */}
          <div className="mt-5 rounded-xl border border-[#C59B38]/60 bg-[#FDF8E8] px-4 py-4 text-center">
            <p className="text-lg sm:text-2xl font-bold text-[#0B4631]">
              ৳ {formatBdtNumberBn(data.amountBdt)}.০০ — {words.bn}
            </p>
            <p className="mt-0.5 font-ui text-xs sm:text-sm font-medium text-[#8A691B]">
              ৳ {formatBdtNumberEn(data.amountBdt)}.00 — {words.en}
            </p>
          </div>

          {/* Structured Bilingual Ledger Table (Zero Email / Zero Raw Phone) */}
          <dl className="mt-5 divide-y divide-[#E5E7EB] text-xs sm:text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 py-2.5 items-center">
              <dt className="sm:col-span-5 font-medium text-[#4B5563]">
                রসিদ নম্বর / <span className="font-ui">Receipt No</span>
              </dt>
              <dd className="sm:col-span-7 font-ui font-bold text-[#1F2937]">
                {data.receiptNo}
              </dd>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 py-2.5 items-center">
              <dt className="sm:col-span-5 font-medium text-[#4B5563]">
                ট্রানজেকশন আইডি / <span className="font-ui">Gateway TrxID</span>
              </dt>
              <dd className="sm:col-span-7 font-ui font-bold text-[#0B4631]">
                {data.gatewayTrxId}
              </dd>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 py-2.5">
              <dt className="sm:col-span-5 font-medium text-[#4B5563]">
                দাতার নাম / <span className="font-ui">Donor Name</span>
              </dt>
              <dd className="sm:col-span-7 font-bold text-[#1F2937]">
                {data.donorName}
              </dd>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 py-2.5 items-center">
              <dt className="sm:col-span-5 font-medium text-[#4B5563]">
                ফান্ডের খাত /{" "}
                <span className="font-ui">Shariah Fund Category</span>
              </dt>
              <dd className="sm:col-span-7">
                <span className="inline-flex items-center rounded-full bg-[#EAF4EF] border border-[#0B4631]/20 px-3 py-0.5 text-xs font-bold text-[#0B4631]">
                  {fundMeta.receiptLabelBn}
                </span>
              </dd>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 py-2.5 items-center">
              <dt className="sm:col-span-5 font-medium text-[#4B5563]">
                প্রদানের মাধ্যম / <span className="font-ui">Payment Method</span>
              </dt>
              <dd className="sm:col-span-7">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF8E8] border border-[#C59B38]/35 px-3 py-0.5 font-ui text-xs font-bold text-[#8A691B]">
                  <span
                    style={{ backgroundColor: channelMeta.brandDotColor }}
                    className="h-2 w-2 rounded-full"
                    aria-hidden="true"
                  />
                  <span>{channelMeta.verifiedBadgeText}</span>
                </span>
              </dd>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 py-2.5">
              <dt className="sm:col-span-5 font-medium text-[#4B5563]">
                তারিখ ও সময় / <span className="font-ui">Date &amp; Time</span>
              </dt>
              <dd className="sm:col-span-7 font-medium text-[#1F2937]">
                {data.dateLabelBn}
              </dd>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 py-2.5 items-center">
              <dt className="sm:col-span-5 font-medium text-[#4B5563]">
                স্ট্যাটাস /{" "}
                <span className="font-ui">Verification Status</span>
              </dt>
              <dd className="sm:col-span-7">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF4EF] border border-[#0B4631]/25 px-3 py-0.5 text-xs font-bold text-[#0B4631]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>AUTO-VERIFIED • স্বয়ংক্রিয়ভাবে যাচাইকৃত</span>
                </span>
              </dd>
            </div>
          </dl>

          {/* Conditional SMS Confirmation Pill */}
          {data.smsReceiptSent && (
            <div className="mt-4 flex justify-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF4EF] border border-[#0B4631]/20 px-4 py-1 text-xs font-semibold text-[#0B4631]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  SMS রসিদ পাঠানো হয়েছে •{" "}
                  <span className="font-ui">
                    SMS Confirmation Sent ({maskedPhone})
                  </span>
                </span>
              </span>
            </div>
          )}

          {/* Bottom QR & Official Seal Strip */}
          <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-5 rounded-xl border border-[#E5E7EB] bg-[#F8F7F2] px-4 py-4">
            <div className="flex items-center gap-3.5">
              <ScannableQrSvg value={data.verifyUrl} />
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF4EF] border border-[#0B4631]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#0B4631]">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  <span>QR যাচাইকৃত</span>
                </span>
                <p className="mt-1 font-ui text-xs text-[#4B5563]">
                  Scan to Verify Receipt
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

            <AccountsOfficialSeal />
          </div>

          {/* Closing Dua */}
          <div className="mt-5 border-t border-[#E5E7EB] pt-4 text-center">
            <p className="text-xs sm:text-sm font-medium text-[#0B4631]">
              “আল্লাহ তাআলা আপনার দান কবুল করুন এবং উত্তম জাযা দান করুন। আমীন।”
            </p>
            <p className="mt-0.5 font-ui text-[11px] text-[#4B5563]">
              “May Allah accept your donation and grant you the best reward. Ameen.”
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
