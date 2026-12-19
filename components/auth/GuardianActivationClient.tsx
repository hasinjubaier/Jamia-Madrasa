"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  MessageSquare,
  Phone,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { MadrasaLogo } from "@/components/brand/MadrasaLogo";
import {
  IslamicGeometricOverlay,
  MosqueArchSilhouette,
} from "@/components/brand/IslamicPattern";
import { OtpPinInput } from "@/components/auth/OtpPinInput";
import { toBanglaDigits } from "@/lib/hijri";

export function GuardianActivationClient() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);

  const [rollNumber, setRollNumber] = useState("");
  const [phone, setPhone] = useState("");

  const [activationToken, setActivationToken] = useState("");
  const [studentNameBn, setStudentNameBn] = useState("");
  const [canonicalRoll, setCanonicalRoll] = useState("");
  const [maskedPhone, setMaskedPhone] = useState("");
  const [sandboxOtpHint, setSandboxOtpHint] = useState<string | null>(null);
  const [resendCooldownSec, setResendCooldownSec] = useState(0);

  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (resendCooldownSec <= 0) return;
    const timer = setInterval(() => {
      setResendCooldownSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldownSec]);

  async function requestActivationOtp(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/auth/activate/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rollNumber, phone }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error ?? "তথ্য যাচাই করা যায়নি।");
        return;
      }

      setActivationToken(json.activationToken);
      setStudentNameBn(json.studentNameBn ?? "");
      setCanonicalRoll(json.rollNumber ?? rollNumber);
      setMaskedPhone(json.maskedPhone ?? "");
      setSandboxOtpHint(json.sandboxOtpHint ?? null);
      setResendCooldownSec(json.resendAfterSec ?? 60);
      setOtp("");
      setStep(2);
    } catch {
      setErrorMsg("সার্ভারে সংযোগ সমস্যা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleConfirmActivation(e: React.FormEvent) {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);

    if (otp.trim().length !== 6) {
      setErrorMsg("অনুগ্রহ করে ৬-সংখ্যার সম্পূর্ণ ওটিপি কোড দিন।");
      return;
    }
    if (newPassword.length < 8) {
      setErrorMsg("নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে (অক্ষর ও সংখ্যা সহ)।");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("নতুন পাসওয়ার্ড ও নিশ্চিতকরণ পাসওয়ার্ড মিলছে না।");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/activate/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activationToken,
          otp,
          newPassword,
          confirmPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error ?? "অ্যাকাউন্ট সক্রিয় করা সম্ভব হয়নি।");
        return;
      }

      router.push(json.redirectTo || "/login?activated=1");
      router.refresh();
    } catch {
      setErrorMsg("সার্ভারে সংযোগ সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8F7F2] lg:grid lg:grid-cols-12">
      {/* Left Trust Panel (45% Desktop) */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#0B4631] to-[#073323] text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:px-10 lg:py-8">
        <IslamicGeometricOverlay className="text-white" />
        <MosqueArchSilhouette
          side="right"
          className="h-72 w-72 opacity-80"
        />

        <div className="relative z-10">
          <MadrasaLogo variant="dark" />
        </div>

        <div className="relative z-10 my-auto py-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#C59B38]/60 bg-[#073323]/75 px-3.5 py-1 text-xs font-semibold text-[#FDF8E8]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#C59B38]" aria-hidden="true" />
            <span>অভিভাবক অ্যাকাউন্ট সক্রিয়করণ • VERIFIED ACTIVATION</span>
          </span>

          <h1 className="mt-5 font-display text-3xl font-bold leading-tight text-white xl:text-4xl">
            Activate Guardian Portal
          </h1>
          <p className="mt-2 text-lg font-medium text-[#FDF8E8]/95">
            ভর্তিকৃত শিক্ষার্থীর অভিভাবক অ্যাকাউন্ট চালু করুন
          </p>

          <div className="mt-7 space-y-3">
            <div className="flex items-start gap-3 rounded-xl border border-white/15 bg-[#073323]/60 p-3.5 backdrop-blur-xs">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#C59B38]/20 text-[#C59B38]">
                <BadgeCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">
                  ১. শিক্ষার্থীর রোল ও নিবন্ধিত মোবাইল যাচাই
                </p>
                <p className="text-xs text-white/75">
                  ভর্তি ফরমে দেওয়া রোল এবং অভিভাবকের মোবাইল নম্বর প্রদান করুন
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-white/15 bg-[#073323]/60 p-3.5 backdrop-blur-xs">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#C59B38]/20 text-[#C59B38]">
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">
                  ২. ৬-সংখ্যার ২এফএ ওটিপি নিশ্চিতকরণ
                </p>
                <p className="text-xs text-white/75">
                  নিবন্ধিত মোবাইলে পাঠানো ৬-সংখ্যার সাময়িক ওটিপি কোড দিন
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-white/15 bg-[#073323]/60 p-3.5 backdrop-blur-xs">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#C59B38]/20 text-[#C59B38]">
                <Lock className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">
                  ৩. নিরাপদ পাসওয়ার্ড সেট করে লগইন
                </p>
                <p className="text-xs text-white/75">
                  অনন্য ও শক্তিশালী পাসওয়ার্ড সেট করে ড্যাশবোর্ডে প্রবেশ করুন
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 border-t border-white/15 pt-4 text-xs text-white/70">
          আইটি ও ডিজিটাল প্রশাসন সেল • জামিয়া মাদ্রাসা • হাটহাজারী, চট্টগ্রাম
        </p>
      </aside>

      {/* Mobile Compact Emerald Header (< 1024px) */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0B4631] to-[#073323] px-4 pt-4 pb-12 text-white lg:hidden">
        <IslamicGeometricOverlay className="text-white" />
        <div className="relative z-10 flex items-center justify-between">
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#FDF8E8]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>লগইন পেজ</span>
          </Link>
          <span className="font-ui text-[11px] font-semibold text-[#FDF8E8]/80">
            VERIFIED ACTIVATION
          </span>
        </div>

        <div className="relative z-10 mt-3 flex flex-col items-center text-center">
          <MadrasaLogo variant="dark" compact />
          <h1 className="mt-3 text-xl font-bold text-white">
            অভিভাবক অ্যাকাউন্ট অ্যাক্টিভেশন
          </h1>
          <p className="mt-0.5 font-ui text-xs text-white/80">
            Activate Guardian Portal Account
          </p>
        </div>
      </div>

      {/* Right Workspace (55% Desktop) */}
      <div className="relative z-10 flex flex-col justify-between px-4 pb-8 pt-0 sm:px-8 lg:col-span-7 lg:py-8">
        <div className="hidden lg:flex justify-end">
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#4B5563] shadow-xs transition-colors hover:border-[#0B4631] hover:text-[#0B4631]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>লগইন পেজে ফিরে যান / Back to Login</span>
          </Link>
        </div>

        <div className="mx-auto -mt-6 w-full max-w-[520px] lg:my-auto lg:mt-0">
          <div className="rounded-2xl border border-[#E5E7EB] border-t-4 border-t-[#C59B38] bg-white p-5 sm:p-8 shadow-md">
            {/* Card Header */}
            <div className="mb-5 flex items-center gap-3 border-b border-[#E5E7EB] pb-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAF4EF] text-[#0B4631]">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#1F2937]">
                  অভিভাবক অ্যাকাউন্ট অ্যাক্টিভেশন •{" "}
                  <span className="font-ui text-sm sm:text-base font-semibold text-[#0B4631]">
                    Guardian Activation
                  </span>
                </h2>
                <p className="text-xs text-[#4B5563]">
                  ভর্তিকৃত শিক্ষার্থীর তথ্য ও ওটিপি দিয়ে অ্যাকাউন্ট চালু করুন
                </p>
              </div>
            </div>

            {/* 2-Step Horizontal Stepper */}
            <div className="mb-6 flex items-center justify-center gap-3 text-xs font-semibold">
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full ${
                    step === 1
                      ? "bg-[#0B4631] text-white"
                      : "bg-[#EAF4EF] text-[#0B4631]"
                  }`}
                >
                  {step === 2 ? (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    "১"
                  )}
                </span>
                <span className={step === 1 ? "text-[#0B4631]" : "text-[#4B5563]"}>
                  ১. তথ্য যাচাই
                </span>
              </div>
              <span className="h-px w-10 bg-[#E5E7EB]" aria-hidden="true" />
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full ${
                    step === 2
                      ? "bg-[#C59B38] text-white"
                      : "bg-[#F3F4F6] text-[#6B7280]"
                  }`}
                >
                  ২
                </span>
                <span className={step === 2 ? "text-[#1F2937]" : "text-[#6B7280]"}>
                  ২. ওটিপি ও পাসওয়ার্ড
                </span>
              </div>
            </div>

            {step === 1 ? (
              <form onSubmit={requestActivationOtp} className="space-y-4">
                <div>
                  <label
                    htmlFor="activate-roll"
                    className="mb-1.5 block text-xs font-semibold text-[#1F2937]"
                  >
                    শিক্ষার্থীর রোল নম্বর / Student Roll No{" "}
                    <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <BadgeCheck
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
                      aria-hidden="true"
                    />
                    <input
                      id="activate-roll"
                      type="text"
                      value={rollNumber}
                      onChange={(e) => setRollNumber(e.target.value)}
                      required
                      placeholder="যেমন: JM-HIFZ-101 বা JM-1448-0101"
                      className="min-h-[46px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 pl-10 pr-3 font-ui text-sm text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B4631]/15"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="activate-phone"
                    className="mb-1.5 block text-xs font-semibold text-[#1F2937]"
                  >
                    নিবন্ধিত অভিভাবক মোবাইল নম্বর / Registered Guardian Mobile{" "}
                    <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <Phone
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
                      aria-hidden="true"
                    />
                    <input
                      id="activate-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                      placeholder="+880 1712-345678"
                      className="min-h-[46px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 pl-10 pr-3 font-ui text-sm text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B4631]/15"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                  >
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B4631] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#073323] disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>তথ্য যাচাই হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      <span>ওটিপি পাঠান ও এগিয়ে যান • Verify & Send OTP →</span>
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmActivation} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0B4631]/20 bg-[#EAF4EF]/65 px-3.5 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-[#0B4631]">
                      {studentNameBn || "ভর্তিকৃত শিক্ষার্থী"} ({canonicalRoll})
                    </p>
                    <p className="font-ui text-[11px] text-[#4B5563]">
                      ওটিপি প্রেরিত: {maskedPhone}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      setErrorMsg(null);
                    }}
                    className="min-h-[36px] rounded-md px-2 text-xs font-semibold text-[#0B4631] hover:underline"
                  >
                    তথ্য পরিবর্তন
                  </button>
                </div>

                {sandboxOtpHint && (
                  <div className="rounded-lg border border-[#C59B38]/40 bg-[#FDF8E8] px-3.5 py-2 text-xs text-[#8A691B]">
                    <span className="font-semibold">
                      স্যান্ডবক্স অ্যাক্টিভেশন ওটিপি (Dev Only):
                    </span>{" "}
                    <span className="font-ui font-bold tracking-widest text-[#1F2937]">
                      {sandboxOtpHint}
                    </span>
                  </div>
                )}

                <div>
                  <label className="mb-2 block text-xs font-semibold text-[#1F2937]">
                    ৬-সংখ্যার ২এফএ ওটিপি কোড / 6-Digit 2FA OTP Code{" "}
                    <span className="text-red-600">*</span>
                  </label>
                  <OtpPinInput
                    value={otp}
                    onChange={setOtp}
                    disabled={isSubmitting}
                  />
                  <div className="mt-2 flex items-center justify-end">
                    <button
                      type="button"
                      disabled={resendCooldownSec > 0 || isSubmitting}
                      onClick={() => requestActivationOtp()}
                      className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#0B4631] hover:underline disabled:cursor-not-allowed disabled:text-[#6B7280]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      {resendCooldownSec > 0 ? (
                        <span>
                          পুনরায় ওটিপি পাঠান ({toBanglaDigits(resendCooldownSec)}সে)
                        </span>
                      ) : (
                        <span>পুনরায় ওটিপি পাঠান / Resend OTP</span>
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="activate-new-pw"
                    className="mb-1.5 block text-xs font-semibold text-[#1F2937]"
                  >
                    নতুন পাসওয়ার্ড / Set New Password{" "}
                    <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <KeyRound
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
                      aria-hidden="true"
                    />
                    <input
                      id="activate-new-pw"
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={8}
                      placeholder="কমপক্ষে ৮ অক্ষর (অক্ষর + সংখ্যা)"
                      className="min-h-[46px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 pl-10 pr-11 font-ui text-sm text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B4631]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((v) => !v)}
                      aria-label="পাসওয়ার্ড দেখুন"
                      className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[#4B5563] hover:bg-[#EAF4EF]"
                    >
                      {showNewPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="activate-confirm-pw"
                    className="mb-1.5 block text-xs font-semibold text-[#1F2937]"
                  >
                    পাসওয়ার্ড নিশ্চিত করুন / Confirm Password{" "}
                    <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
                      aria-hidden="true"
                    />
                    <input
                      id="activate-confirm-pw"
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={8}
                      placeholder="পুনরায় পাসওয়ার্ডটি লিখুন"
                      className="min-h-[46px] w-full rounded-lg border border-[#E5E7EB] bg-[#F8F7F2]/60 pl-10 pr-11 font-ui text-sm text-[#1F2937] focus:border-[#0B4631] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B4631]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label="নিশ্চিতকরণ পাসওয়ার্ড দেখুন"
                      className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[#4B5563] hover:bg-[#EAF4EF]"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                  >
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B4631] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#073323] disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>অ্যাকাউন্ট সক্রিয় হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>অ্যাকাউন্ট সক্রিয় করুন • Activate Account →</span>
                    </>
                  )}
                </button>
              </form>
            )}

            <p className="mt-5 border-t border-[#E5E7EB] pt-3.5 text-center text-[11px] text-[#4B5563]">
              নতুন স্টাফ অ্যাকাউন্টের জন্য অ্যাডমিন/আইটি সেলে যোগাযোগ করুন (
              <span className="font-ui font-medium">+880 1712-345678</span>)
            </p>
          </div>
        </div>

        <div className="hidden lg:block" />
      </div>
    </div>
  );
}
