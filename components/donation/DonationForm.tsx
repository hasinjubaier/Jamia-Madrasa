"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Heart,
  Loader2,
  Lock,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  type DonationFieldErrors,
  type DonationFormInput,
  FUND_OPTIONS,
  getChannelMeta,
  getFundMeta,
  getImpactMessageBn,
  type OnlinePaymentChannel,
  PAYMENT_CHANNELS,
  type ShariahFundType,
  validateDonationInput,
} from "@/lib/validation/donation";
import { formatBdtNumberBn, formatBdtNumberEn } from "@/lib/zakat";

const QUICK_AMOUNTS = [500, 1000, 3000, 5000, 10000] as const;

interface DonationFormProps {
  selectedFund: ShariahFundType;
  amountBdt: number;
  highlightImpact: boolean;
  onFundChange: (fund: ShariahFundType) => void;
  onAmountChange: (amount: number) => void;
}

interface InitiatedDonationModalData {
  receiptNo: string;
  amountBdt: number;
  fundType: ShariahFundType;
  channel: OnlinePaymentChannel;
}

export function DonationForm({
  selectedFund,
  amountBdt,
  highlightImpact,
  onFundChange,
  onAmountChange,
}: DonationFormProps) {
  const router = useRouter();
  const [isCustomAmount, setIsCustomAmount] = useState(false);
  const [donorName, setDonorName] = useState("");
  const [donorPhone, setDonorPhone] = useState("");
  const [donorEmail, setDonorEmail] = useState("");
  const [smsReceiptSent, setSmsReceiptSent] = useState(true);
  const [channel, setChannel] = useState<OnlinePaymentChannel>("BKASH");

  const [errors, setErrors] = useState<DonationFieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [sandboxModal, setSandboxModal] =
    useState<InitiatedDonationModalData | null>(null);
  const [sandboxBusy, setSandboxBusy] = useState(false);

  useEffect(() => {
    if (!sandboxModal) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !sandboxBusy) {
        setSandboxModal(null);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [sandboxModal, sandboxBusy]);

  const clearError = (key: keyof DonationFormInput) => {
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (serverError) setServerError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const payload: DonationFormInput = {
      fundType: selectedFund,
      amountBdt,
      donorName,
      donorPhone,
      donorEmail,
      channel,
      smsReceiptSent,
    };

    const validationErrors = validateDonationInput(payload);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setServerError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/donation/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        receiptNo?: string;
        amountBdt?: number;
        fundType?: ShariahFundType;
        channel?: OnlinePaymentChannel;
        gatewayMode?: "LIVE" | "SANDBOX";
        error?: string;
        fieldErrors?: DonationFieldErrors;
      };

      if (!res.ok || !data.receiptNo) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        setServerError(
          data.error ?? "অনুদান প্রক্রিয়া শুরু করতে সমস্যা হয়েছে।"
        );
        setIsSubmitting(false);
        return;
      }

      setIsSubmitting(false);
      setSandboxModal({
        receiptNo: data.receiptNo,
        amountBdt: data.amountBdt ?? amountBdt,
        fundType: data.fundType ?? selectedFund,
        channel: data.channel ?? channel,
      });
    } catch {
      setServerError(
        "নেটওয়ার্ক সংযোগে সমস্যা হচ্ছে। অনুগ্রহ করে আবার চেষ্টা করুন।"
      );
      setIsSubmitting(false);
    }
  };

  const handleSandboxOutcome = async (outcome: "SUCCESS" | "FAILED") => {
    if (!sandboxModal || sandboxBusy) return;
    setSandboxBusy(true);
    setServerError(null);

    try {
      const res = await fetch("/api/donation/sandbox-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          receiptNo: sandboxModal.receiptNo,
          outcome,
        }),
      });
      const data = (await res.json()) as {
        status?: string;
        gatewayTrxId?: string;
        error?: string;
      };

      if (!res.ok || data.status === "FAILED" || !data.gatewayTrxId) {
        setSandboxModal(null);
        setSandboxBusy(false);
        setServerError(
          data.status === "FAILED"
            ? "পেমেন্ট গেটওয়ে থেকে লেনদেনটি বাতিল বা ব্যর্থ হয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।"
            : (data.error ?? "পেমেন্ট যাচাই করতে ব্যর্থ হয়েছে।")
        );
        return;
      }

      router.push(
        `/donation/receipt/${encodeURIComponent(data.gatewayTrxId)}`
      );
    } catch {
      setSandboxModal(null);
      setSandboxBusy(false);
      setServerError("গেটওয়ে যাচাইকরণের সময় সংযোগ বিচ্ছিন্ন হয়েছে।");
    }
  };

  const impactMessage = getImpactMessageBn(selectedFund, amountBdt);
  const selectedFundMeta = getFundMeta(selectedFund);

  return (
    <>
      <form
        id="donation-form-card"
        onSubmit={handleSubmit}
        noValidate
        className="scroll-mt-24 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-5 sm:p-7 md:p-8 shadow-sm space-y-6"
      >
        {/* Step 1: Select Shariah Fund */}
        <fieldset>
          <legend className="text-base sm:text-lg font-bold text-[#1F2937] mb-3">
            ১. অনুদানের তহবিল নির্বাচন করুন
          </legend>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {FUND_OPTIONS.map((fund) => {
              const active = selectedFund === fund.type;
              return (
                <label
                  key={fund.type}
                  className={`relative flex min-h-[96px] cursor-pointer items-start gap-3 rounded-xl border p-4 transition-all focus-within:ring-2 focus-within:ring-[#C59B38] ${
                    active
                      ? "border-[#0B4631] bg-[#EAF4EF]/65 ring-1 ring-[#0B4631]"
                      : "border-[#E5E7EB] bg-white hover:border-[#0B4631]/40"
                  }`}
                >
                  <input
                    type="radio"
                    name="fundType"
                    value={fund.type}
                    checked={active}
                    onChange={() => {
                      onFundChange(fund.type);
                      clearError("fundType");
                    }}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      active
                        ? "border-[#0B4631] bg-[#0B4631] text-white"
                        : "border-[#9CA3AF] bg-white"
                    }`}
                  >
                    {active && <Check className="h-3 w-3" />}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="font-ui text-xs sm:text-[13px] font-bold text-[#1F2937]">
                        {fund.titleEn}
                      </span>
                      {fund.priorityBadgeBn && (
                        <span className="inline-flex rounded-full bg-[#FDF8E8] border border-[#C59B38]/40 px-2 py-0.5 text-[10px] font-semibold text-[#8A691B]">
                          {fund.priorityBadgeBn}
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-xs sm:text-sm font-semibold text-[#0B4631]">
                      {fund.titleBn}
                    </span>
                    <span className="mt-1 block text-[11px] sm:text-xs text-[#4B5563]">
                      {fund.descriptionBn}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          <p className="mt-2.5 text-xs text-[#4B5563] bg-[#F8F7F2] rounded-lg px-3 py-2 border border-[#E5E7EB]">
            <strong className="text-[#0B4631]">শরয়ি নীতি:</strong>{" "}
            {selectedFundMeta.shariahNoteBn}
          </p>
        </fieldset>

        {/* Step 2: Select Amount */}
        <div>
          <label
            htmlFor="donationAmountInput"
            className="block text-base sm:text-lg font-bold text-[#1F2937] mb-3"
          >
            ২. অনুদানের পরিমাণ (BDT)
          </label>

          {/* Quick Amount Pills */}
          <div className="flex flex-wrap gap-2 mb-3">
            {QUICK_AMOUNTS.map((preset) => {
              const isSelected = !isCustomAmount && amountBdt === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setIsCustomAmount(false);
                    onAmountChange(preset);
                    clearError("amountBdt");
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38] ${
                    isSelected
                      ? "border-[#0B4631] bg-[#0B4631] text-white shadow-xs"
                      : "border-[#E5E7EB] bg-[#F8F7F2] text-[#1F2937] hover:border-[#0B4631]/40 hover:bg-[#EAF4EF]/50"
                  }`}
                >
                  {isSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  <span>৳ {formatBdtNumberBn(preset)}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setIsCustomAmount(true);
                clearError("amountBdt");
              }}
              className={`inline-flex min-h-[44px] items-center rounded-lg border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38] ${
                isCustomAmount
                  ? "border-[#0B4631] bg-[#0B4631] text-white shadow-xs"
                  : "border-[#E5E7EB] bg-[#F8F7F2] text-[#1F2937] hover:border-[#0B4631]/40"
              }`}
            >
              Custom (অন্যান্য)
            </button>
          </div>

          {/* Numeric Input */}
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-[#0B4631]">
              ৳
            </span>
            <input
              id="donationAmountInput"
              name="amountBdt"
              type="number"
              min={10}
              max={5000000}
              step={1}
              value={Number.isFinite(amountBdt) ? amountBdt : ""}
              onChange={(e) => {
                setIsCustomAmount(true);
                const val = Number(e.target.value);
                onAmountChange(Number.isFinite(val) ? Math.trunc(val) : 0);
                clearError("amountBdt");
              }}
              aria-invalid={Boolean(errors.amountBdt)}
              className="w-full min-h-[48px] rounded-lg border border-[#E5E7EB] bg-white pl-10 pr-4 py-2.5 font-ui text-lg font-bold text-[#1F2937] focus:border-[#0B4631] focus:outline-none focus:ring-2 focus:ring-[#0B4631]/20"
            />
          </div>
          {errors.amountBdt && (
            <p className="mt-1 text-xs text-red-600">{errors.amountBdt}</p>
          )}

          {/* Dynamic Impact Notice */}
          <div
            className={`mt-3 flex items-start gap-2.5 rounded-lg border px-4 py-2.5 text-xs sm:text-[13px] font-medium transition-all ${
              highlightImpact
                ? "border-[#C59B38] bg-[#FDF8E8] text-[#073323] ring-2 ring-[#C59B38]/30"
                : "border-[#0B4631]/15 bg-[#EAF4EF] text-[#0B4631]"
            }`}
          >
            <Heart
              className={`h-4 w-4 shrink-0 mt-0.5 ${
                highlightImpact ? "text-[#C59B38]" : "text-[#E11D48]"
              }`}
              aria-hidden="true"
            />
            <span>{impactMessage}</span>
          </div>
        </div>

        {/* Step 3: Donor Details */}
        <div>
          <h3 className="text-base sm:text-lg font-bold text-[#1F2937] mb-3">
            ৩. দাতার তথ্য
          </h3>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div>
              <label
                htmlFor="donorName"
                className="block text-xs font-semibold text-[#1F2937] mb-1"
              >
                দাতার নাম / Donor Name <span className="text-red-600">*</span>
              </label>
              <input
                id="donorName"
                name="donorName"
                type="text"
                value={donorName}
                onChange={(e) => {
                  setDonorName(e.target.value);
                  clearError("donorName");
                }}
                placeholder="যেমন: মুহাম্মাদ আব্দুর রহমান"
                aria-invalid={Boolean(errors.donorName)}
                className="w-full min-h-[44px] rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus:ring-2 focus:ring-[#0B4631]/20"
              />
              {errors.donorName && (
                <p className="mt-1 text-xs text-red-600">{errors.donorName}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="donorPhone"
                className="block text-xs font-semibold text-[#1F2937] mb-1"
              >
                মোবাইল নম্বর / Mobile <span className="text-red-600">*</span>
              </label>
              <input
                id="donorPhone"
                name="donorPhone"
                type="tel"
                inputMode="tel"
                value={donorPhone}
                onChange={(e) => {
                  setDonorPhone(e.target.value);
                  clearError("donorPhone");
                }}
                placeholder="01712-345678"
                aria-invalid={Boolean(errors.donorPhone)}
                className="w-full min-h-[44px] rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 font-ui text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus:ring-2 focus:ring-[#0B4631]/20"
              />
              {errors.donorPhone && (
                <p className="mt-1 text-xs text-red-600">{errors.donorPhone}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="donorEmail"
                className="block text-xs font-semibold text-[#1F2937] mb-1"
              >
                ইমেইল / Email (ঐচ্ছিক)
              </label>
              <input
                id="donorEmail"
                name="donorEmail"
                type="email"
                value={donorEmail}
                onChange={(e) => {
                  setDonorEmail(e.target.value);
                  clearError("donorEmail");
                }}
                placeholder="donor@example.com"
                aria-invalid={Boolean(errors.donorEmail)}
                className="w-full min-h-[44px] rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 font-ui text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus:ring-2 focus:ring-[#0B4631]/20"
              />
              {errors.donorEmail && (
                <p className="mt-1 text-xs text-red-600">{errors.donorEmail}</p>
              )}
            </div>
          </div>

          <label className="mt-3 inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-xs sm:text-sm font-medium text-[#1F2937]">
            <input
              type="checkbox"
              checked={smsReceiptSent}
              onChange={(e) => setSmsReceiptSent(e.target.checked)}
              className="h-4 w-4 rounded border-[#0B4631] accent-[#0B4631]"
            />
            <span>
              এসএমএস রসিদ গ্রহণ করুন{" "}
              <span className="font-ui text-xs text-[#4B5563]">
                (Send SMS Donation Receipt)
              </span>
            </span>
          </label>
        </div>

        {/* Step 4: Payment Channel Tiles */}
        <fieldset>
          <legend className="text-base sm:text-lg font-bold text-[#1F2937] mb-3">
            ৪. পেমেন্ট মাধ্যম নির্বাচন করুন
          </legend>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PAYMENT_CHANNELS.map((ch) => {
              const active = channel === ch.channel;
              return (
                <label
                  key={ch.channel}
                  className={`flex min-h-[54px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-center transition-all focus-within:ring-2 focus-within:ring-[#C59B38] ${
                    active
                      ? "border-[#0B4631] bg-[#EAF4EF] ring-1 ring-[#0B4631] shadow-2xs"
                      : "border-[#E5E7EB] bg-white hover:border-[#0B4631]/40"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentChannel"
                    value={ch.channel}
                    checked={active}
                    onChange={() => {
                      setChannel(ch.channel);
                      clearError("channel");
                    }}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: ch.brandDotColor }}
                    className="h-3 w-3 shrink-0 rounded-full"
                  />
                  <span className="text-xs sm:text-[13px] font-bold text-[#1F2937]">
                    {ch.labelEn}{" "}
                    <span className="font-sans font-medium text-[#4B5563]">
                      ({ch.labelBn})
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          {errors.channel && (
            <p className="mt-1 text-xs text-red-600">{errors.channel}</p>
          )}
        </fieldset>

        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs sm:text-sm text-red-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        )}

        {/* Primary Gold CTA */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#C59B38] hover:bg-[#B0882C] px-6 py-3.5 text-sm sm:text-base font-bold text-white shadow-sm transition-colors cursor-pointer disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4631]"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              <span>নিরাপদ পেমেন্ট সেশন তৈরি হচ্ছে...</span>
            </>
          ) : (
            <>
              <span className="font-ui">Donate Securely Now •</span>
              <span>
                এখনই দান করুন (৳ {formatBdtNumberBn(amountBdt > 0 ? amountBdt : 0)})
              </span>
              <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      {/* Verified Sandbox Payment Gateway Confirmation Modal */}
      {sandboxModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sandbox-gateway-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-[#073323]/70 backdrop-blur-xs"
            onClick={() => {
              if (!sandboxBusy) setSandboxModal(null);
            }}
          />

          <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#0B4631] px-5 py-4 text-white border-b-2 border-[#C59B38]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#C59B38]" aria-hidden="true" />
                <h3
                  id="sandbox-gateway-title"
                  className="font-ui text-sm sm:text-base font-bold"
                >
                  Verified Sandbox Payment Gateway
                </h3>
              </div>
              <button
                type="button"
                disabled={sandboxBusy}
                onClick={() => setSandboxModal(null)}
                aria-label="Close gateway modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4 bg-[#F8F7F2]">
              <div className="rounded-xl border border-[#C59B38]/40 bg-[#FDF8E8] p-3.5 text-xs text-[#8A691B]">
                লাইভ মার্চেন্ট কী (.env) সেট না থাকায় এটি একটি স্বাক্ষরিত (HMAC-SHA256)
                স্যান্ডবক্স পেমেন্ট কনফার্মেশন প্যানেল। সম্পন্ন করলে প্রকৃত সার্ভার-সাইড
                ওয়েবহুক যাচাইকরণ চলবে।
              </div>

              <dl className="rounded-xl border border-[#E5E7EB] bg-white p-4 divide-y divide-[#E5E7EB] text-xs sm:text-sm">
                <div className="flex justify-between py-2">
                  <dt className="text-[#4B5563]">Receipt No</dt>
                  <dd className="font-ui font-bold text-[#0B4631]">
                    {sandboxModal.receiptNo}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[#4B5563]">Shariah Fund</dt>
                  <dd className="font-semibold text-[#1F2937] text-right">
                    {getFundMeta(sandboxModal.fundType).titleBn}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[#4B5563]">Payment Channel</dt>
                  <dd className="font-ui font-semibold text-[#1F2937]">
                    {getChannelMeta(sandboxModal.channel).labelEn} (
                    {getChannelMeta(sandboxModal.channel).labelBn})
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[#4B5563]">Payable Amount</dt>
                  <dd className="font-ui text-base font-bold text-[#0B4631]">
                    ৳ {formatBdtNumberEn(sandboxModal.amountBdt)}
                  </dd>
                </div>
              </dl>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  disabled={sandboxBusy}
                  onClick={() => void handleSandboxOutcome("SUCCESS")}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B4631] hover:bg-[#073323] px-4 py-2.5 text-sm font-semibold text-[#F5D78E] shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                >
                  {sandboxBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>পেমেন্ট সম্পন্ন ও যাচাই করুন (Confirm Payment)</span>
                </button>

                <button
                  type="button"
                  disabled={sandboxBusy}
                  onClick={() => void handleSandboxOutcome("FAILED")}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-[#E5E7EB] bg-white hover:bg-red-50 px-4 py-2 font-ui text-xs font-semibold text-[#4B5563] hover:text-red-700 transition-colors cursor-pointer disabled:opacity-60"
                >
                  Simulate Failed Payment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
