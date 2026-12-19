"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Loader2,
  Lock,
  Phone,
  ShieldCheck,
  User,
  Users,
  X,
} from "lucide-react";
import { MadrasaLogo } from "@/components/brand/MadrasaLogo";
import {
  IslamicGeometricOverlay,
  MosqueArchSilhouette,
} from "@/components/brand/IslamicPattern";
import { OtpPinInput } from "@/components/auth/OtpPinInput";
import { LOGIN_TABS, type LoginTabKey } from "@/lib/validation/auth";
import { toBanglaDigits } from "@/lib/hijri";

interface LoginGatewayClientProps {
  requestedNext?: string;
  activated?: boolean;
}

export function LoginGatewayClient({
  requestedNext,
  activated = false,
}: LoginGatewayClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<LoginTabKey>("GUARDIAN");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [step, setStep] = useState<"CREDENTIALS" | "OTP">("CREDENTIALS");
  const [challengeToken, setChallengeToken] = useState("");
  const [otp, setOtp] = useState("");
  const [maskedPhone, setMaskedPhone] = useState("");
  const [sandboxOtpHint, setSandboxOtpHint] = useState<string | null>(null);
  const [resendCooldownSec, setResendCooldownSec] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showHelpModal, setShowHelpModal] = useState(false);

  useEffect(() => {
    if (resendCooldownSec <= 0) return;
    const timer = setInterval(() => {
      setResendCooldownSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldownSec]);

  async function handleStep1SendOtp(e: React.FormEvent) {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roleTab: activeTab,
          identifier,
          password,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        challengeToken?: string;
        resendAfterSec?: number;
        maskedPhone?: string;
        sandboxOtpHint?: string;
      };

      if (!res.ok || !json.ok || !json.challengeToken) {
        setErrorMsg(
          json.error ??
            "মোবাইল/আইডি, রোল অথবা পাসওয়ার্ড সঠিক নয়। (Invalid credentials)"
        );
      } else {
        setChallengeToken(json.challengeToken);
        setMaskedPhone(json.maskedPhone ?? "");
        setResendCooldownSec(json.resendAfterSec ?? 60);
        setSandboxOtpHint(json.sandboxOtpHint ?? null);
        setOtp("");
        setStep("OTP");
      }
    } catch {
      setErrorMsg("সার্ভারের সাথে সংযোগ বিচ্ছিন্ন হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleStep2VerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeToken,
          otp,
          next: requestedNext,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        redirectTo?: string;
      };

      if (!res.ok || !json.ok || !json.redirectTo) {
        setErrorMsg(
          json.error ?? "ওটিপি কোডটি সঠিক নয় অথবা মেয়াদোত্তীর্ণ হয়েছে।"
        );
      } else {
        router.push(json.redirectTo);
        router.refresh();
      }
    } catch {
      setErrorMsg("সার্ভারের সাথে সংযোগ বিচ্ছিন্ন হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResendOtp() {
    if (resendCooldownSec > 0 || isSubmitting || !challengeToken) return;
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeToken }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        challengeToken?: string;
        resendAfterSec?: number;
        retryAfterSec?: number;
        sandboxOtpHint?: string;
      };

      if (!res.ok || !json.ok || !json.challengeToken) {
        if (json.retryAfterSec) setResendCooldownSec(json.retryAfterSec);
        setErrorMsg(json.error ?? "নতুন ওটিপি পাঠানো সম্ভব হয়নি।");
      } else {
        setChallengeToken(json.challengeToken);
        setResendCooldownSec(json.resendAfterSec ?? 60);
        setSandboxOtpHint(json.sandboxOtpHint ?? null);
        setOtp("");
      }
    } catch {
      setErrorMsg("নতুন ওটিপি পাঠাতে সমস্যা হয়েছে।");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8F7F2] lg:grid lg:grid-cols-12">
      {/* Desktop Left Trust Panel (45% — >= 1024px) */}
      <aside className="relative hidden lg:flex lg:col-span-5 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0B4631] via-[#093D2A] to-[#073323] p-10 xl:p-12 text-white">
        <IslamicGeometricOverlay className="text-white" />
        <MosqueArchSilhouette
          side="right"
          className="absolute -right-8 bottom-0 h-[360px] w-auto text-[#041F15] opacity-85"
        />

        <div className="relative z-10">
          <MadrasaLogo variant="dark" />
        </div>

        <div className="relative z-10 my-auto py-8 space-y-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C59B38]/60 bg-[#073323]/70 px-4 py-1 text-xs font-semibold text-[#FDF8E8]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#C59B38]" aria-hidden="true" />
            <span>সুরক্ষিত গেটওয়ে • SECURE GATEWAY</span>
          </span>

          <div>
            <h1 className="font-serif text-3xl xl:text-4xl font-semibold tracking-tight text-white">
              Madrasa Digital Portal
            </h1>
            <p className="mt-2 text-lg font-medium text-[#FDF8E8]">
              সুরক্ষিত ডিজিটাল পোর্টাল ও ২-ফ্যাক্টর লগইন
            </p>
            <p className="mt-3 max-w-md text-xs sm:text-sm leading-relaxed text-white/80">
              জামিয়া মাদ্রাসার অভিভাবক, শিক্ষক ও কর্মকর্তাদের জন্য একীভূত অনলাইন প্রশাসন ও শিক্ষা ব্যবস্থাপনা পোর্টাল।
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-start gap-3 rounded-xl border border-white/15 bg-[#073323]/55 px-4 py-3 backdrop-blur-xs">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#C59B38]" aria-hidden="true" />
              <div>
                <p className="font-ui text-xs sm:text-sm font-semibold text-white">
                  2FA Protected Login
                </p>
                <p className="text-xs text-white/75">
                  বাধ্যতামূলক ২-ফ্যাক্টর ওটিপি (SMS / Authenticator)
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-white/15 bg-[#073323]/55 px-4 py-3 backdrop-blur-xs">
              <Users className="mt-0.5 h-5 w-5 shrink-0 text-[#C59B38]" aria-hidden="true" />
              <div>
                <p className="font-ui text-xs sm:text-sm font-semibold text-white">
                  Role-Based Access Control (RBAC)
                </p>
                <p className="text-xs text-white/75">
                  রোল-ভিত্তিক নিরাপদ প্রবেশাধিকার ও ড্যাশবোর্ড সুরক্ষা
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-white/15 bg-[#073323]/55 px-4 py-3 backdrop-blur-xs">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#C59B38]" aria-hidden="true" />
              <div>
                <p className="font-ui text-xs sm:text-sm font-semibold text-white">
                  Encrypted Minor Data Privacy (AES-256)
                </p>
                <p className="text-xs text-white/75">
                  AES-256 এনক্রিপ্টেড শিক্ষার্থী ও অভিভাবক তথ্য সুরক্ষা
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-white/70">
          © ২০২৬ জামিয়া মাদ্রাসা • Jamia Madrasa IT Cell • হাটহাজারী, চট্টগ্রাম
        </p>
      </aside>

      {/* Mobile Compact Header (< 1024px) */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0B4631] to-[#073323] px-4 pt-4 pb-12 text-white lg:hidden">
        <IslamicGeometricOverlay className="text-white" />
        <div className="relative z-10 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#FDF8E8]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>হোম</span>
          </Link>
          <span className="font-ui text-[11px] font-semibold text-[#FDF8E8]/80">
            বাংলা | EN
          </span>
        </div>

        <div className="relative z-10 mt-3 flex flex-col items-center text-center">
          <MadrasaLogo variant="dark" compact />
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#C59B38]/60 bg-[#073323]/75 px-3 py-0.5 text-[11px] font-semibold text-[#FDF8E8]">
            <ShieldCheck className="h-3 w-3 text-[#C59B38]" aria-hidden="true" />
            <span>সুরক্ষিত গেটওয়ে • SECURE 2FA</span>
          </span>
          <h1 className="mt-2 text-xl font-bold text-white">
            সুরক্ষিত ডিজিটাল পোর্টাল
          </h1>
          <p className="mt-0.5 font-ui text-xs text-white/80">
            Madrasa Digital Portal • Role-Based 2FA Login
          </p>
        </div>
      </div>

      {/* Right Workspace (55% Desktop / Overlapping White Card Mobile) */}
      <div className="relative z-10 flex flex-col justify-between px-4 pb-8 pt-0 sm:px-8 lg:col-span-7 lg:py-8">
        {/* Desktop Top-Right Return Link */}
        <div className="hidden lg:flex justify-end">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#4B5563] shadow-xs transition-colors hover:border-[#0B4631] hover:text-[#0B4631]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>হোমপেজে ফিরে যান / Return to Homepage</span>
          </Link>
        </div>

        {/* Centered Login Card */}
        <div className="mx-auto -mt-6 w-full max-w-[490px] lg:my-auto lg:mt-0">
          <div className="rounded-2xl border border-[#E5E7EB] border-t-4 border-t-[#C59B38] bg-white p-5 sm:p-8 shadow-md">
            {/* Header */}
            <div className="mb-5 flex items-center gap-3 border-b border-[#E5E7EB] pb-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAF4EF] text-[#0B4631]">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#1F2937]">
                  ডিজিটাল পোর্টাল লগইন •{" "}
                  <span className="font-ui text-sm sm:text-base font-semibold text-[#0B4631]">
                    Portal Sign In
                  </span>
                </h2>
                <p className="text-xs text-[#4B5563]">
                  আপনার নির্দিষ্ট রোল নির্বাচন করে লগইন করুন
                </p>
              </div>
            </div>

            {activated && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#0B4631]/25 bg-[#EAF4EF] px-3.5 py-2.5 text-xs font-medium text-[#0B4631]"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#0B4631]"
                  aria-hidden="true"
                />
                <span>
                  অ্যাকাউন্ট সফলভাবে সক্রিয় হয়েছে! এখন আপনার মোবাইল নম্বর ও নতুন
                  পাসওয়ার্ড দিয়ে লগইন করুন।
                </span>
              </div>
            )}

            {/* 4 Role Switcher Tabs (2x2 mobile / 4-col desktop) */}
            <div
              role="tablist"
              aria-label="Login Role Selector"
              className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-[#F8F7F2] p-1.5 sm:grid-cols-4"
            >
              {LOGIN_TABS.map((tab) => {
                const isSelected = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    disabled={step === "OTP"}
                    onClick={() => {
                      setActiveTab(tab.key);
                      setErrorMsg(null);
                    }}
                    className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg px-2 py-1.5 text-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38] ${
                      isSelected
                        ? "bg-[#0B4631] text-white shadow-xs"
                        : "text-[#4B5563] hover:bg-white hover:text-[#0B4631]"
                    } ${step === "OTP" ? "opacity-75 cursor-not-allowed" : ""}`}
                  >
                    <span className="text-xs font-bold leading-tight">
                      {tab.labelBn}
                    </span>
                    <span className="font-ui text-[10px] opacity-85">
                      {tab.labelEn}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Main 2-Step Auth Form */}
            <form
              onSubmit={step === "CREDENTIALS" ? handleStep1SendOtp : handleStep2VerifyOtp}
              className="space-y-4"
              noValidate
            >
              <div>
                <label
                  htmlFor="login-identifier"
                  className="mb-1.5 block text-xs font-semibold text-[#4B5563]"
                >
                  মোবাইল নম্বর বা স্টাফ আইডি •{" "}
                  <span className="font-ui">Mobile Number / Staff ID *</span>
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
                    aria-hidden="true"
                  />
                  <input
                    id="login-identifier"
                    type="text"
                    autoComplete="username"
                    disabled={step === "OTP"}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="+880 1811-223344 অথবা STF-1001"
                    className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white py-2 pl-9 pr-3 font-ui text-xs sm:text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38] disabled:bg-[#F8F7F2]"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="login-password"
                    className="text-xs font-semibold text-[#4B5563]"
                  >
                    পাসওয়ার্ড • <span className="font-ui">Password *</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowHelpModal(true)}
                    className="text-[11px] font-semibold text-[#8A691B] hover:underline"
                  >
                    পাসওয়ার্ড ভুলে গেছেন?
                  </button>
                </div>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    disabled={step === "OTP"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white py-2 pl-9 pr-11 font-ui text-xs sm:text-sm text-[#1F2937] focus:border-[#0B4631] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38] disabled:bg-[#F8F7F2]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md text-[#4B5563] hover:text-[#0B4631]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {/* 2FA OTP Section */}
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F7F2]/65 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1F2937]">
                    ২এফএ ওটিপি কোড (SMS / Authenticator) •{" "}
                    <span className="font-ui text-[#0B4631]">2FA OTP Code *</span>
                  </span>
                  {step === "OTP" && maskedPhone && (
                    <span className="font-ui text-[11px] font-medium text-[#0B4631]">
                      Sent to {maskedPhone}
                    </span>
                  )}
                </div>

                {sandboxOtpHint && step === "OTP" && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#C59B38]/40 bg-[#FDF8E8] px-3 py-2 text-xs text-[#8A691B]">
                    <span>
                      Dev Sandbox OTP:{" "}
                      <strong className="font-ui tracking-wider">
                        {sandboxOtpHint}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setOtp(sandboxOtpHint)}
                      className="font-ui text-[11px] font-bold text-[#0B4631] underline"
                    >
                      Auto-fill
                    </button>
                  </div>
                )}

                <OtpPinInput
                  value={otp}
                  onChange={setOtp}
                  disabled={step === "CREDENTIALS" || isSubmitting}
                />

                <div className="flex items-center justify-between text-[11px] text-[#4B5563]">
                  {step === "CREDENTIALS" ? (
                    <span>পাসওয়ার্ড যাচাইয়ের পর ৬-সংখ্যার ওটিপি পাঠানো হবে।</span>
                  ) : resendCooldownSec > 0 ? (
                    <span>
                      পুনরায় ওটিপি পাঠান {toBanglaDigits(resendCooldownSec)}সে{" "}
                      <span className="font-ui">
                        (Resend in {resendCooldownSec}s)
                      </span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={isSubmitting}
                      className="font-semibold text-[#0B4631] hover:underline"
                    >
                      পুনরায় ওটিপি পাঠান (Resend OTP)
                    </button>
                  )}

                  {step === "OTP" && (
                    <button
                      type="button"
                      onClick={() => {
                        setStep("CREDENTIALS");
                        setChallengeToken("");
                        setOtp("");
                        setSandboxOtpHint(null);
                        setErrorMsg(null);
                      }}
                      className="font-medium text-[#4B5563] hover:text-[#1F2937] underline"
                    >
                      পরিবর্তন করুন
                    </button>
                  )}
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
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B4631] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#073323] disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>যাচাই করা হচ্ছে...</span>
                  </>
                ) : step === "CREDENTIALS" ? (
                  <>
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>ওটিপি পাঠান ও এগিয়ে যান • Send 2FA OTP</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    <span className="font-ui">Sign In Securely</span>
                    <span>• নিরাপদে লগইন করুন</span>
                  </>
                )}
              </button>
            </form>

            {/* Trust Pill & Support Link */}
            <div className="mt-4 space-y-2 border-t border-[#E5E7EB] pt-3.5 text-[11px] text-[#4B5563]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowHelpModal(true)}
                  className="inline-flex min-h-[36px] items-center gap-1 font-medium text-[#0B4631] hover:underline"
                >
                  <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>পাসওয়ার্ড সহায়িকা (Help)</span>
                </button>
                <span className="font-ui">
                  আইটি হেল্পলাইন: +880 1712-345678
                </span>
              </div>
              <div className="rounded-lg border border-[#C59B38]/30 bg-[#FDF8E8]/70 px-3 py-2 text-center">
                <Link
                  href="/activate"
                  className="inline-flex min-h-[36px] items-center justify-center font-semibold text-[#0B4631] hover:underline"
                >
                  নতুন ভর্তিকৃত অভিভাবক? অ্যাকাউন্ট অ্যাক্টিভেট করুন →
                </Link>
              </div>
            </div>
          </div>

          {/* Mobile Trust Pill & Footer Box */}
          <div className="mt-4 space-y-3 lg:hidden">
            <div className="flex items-center justify-center gap-1.5 rounded-full border border-[#0B4631]/20 bg-[#EAF4EF] px-4 py-2 text-[11px] font-semibold text-[#0B4631]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>2FA + RBAC + AES-256 সুরক্ষিত • SSL Encrypted Gateway</span>
            </div>

            <div className="rounded-xl border border-[#C59B38]/35 bg-[#FDF8E8] px-4 py-3 text-center text-[11px] text-[#4B5563]">
              <p className="font-bold text-[#8A691B]">
                কারিগরি সহায়তা (IT Helpline):
              </p>
              <p className="mt-0.5 font-ui font-semibold text-[#1F2937]">
                +880 1712-345678 | support@jamiamadrasa.edu.bd
              </p>
              <p className="mt-0.5">সকাল ৮:০০ – বিকাল ৫:০০ (শনি–বৃহস্পতি)</p>
            </div>
          </div>
        </div>

        <div className="hidden lg:block" />
      </div>

      {/* Forgot Password / IT Helpline Recovery Modal */}
      {showHelpModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Password Recovery Guidance"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#073323]/70 p-4 backdrop-blur-xs"
          onClick={() => setShowHelpModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#C59B38]/40 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <h3 className="text-base font-bold text-[#0B4631]">
                পাসওয়ার্ড রিসেট ও আইটি সহায়তা
              </h3>
              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                aria-label="Close modal"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[#E5E7EB] text-[#1F2937] hover:bg-[#EAF4EF]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs sm:text-sm leading-relaxed text-[#4B5563]">
              <p>
                নিরাপত্তার স্বার্থে অভিভাবক ও স্টাফ পাসওয়ার্ড রিসেট মাদ্রাসার আইটি সেল অথবা নাযেমে তালীমাত অফিস কর্তৃক ভেরিফাই হয়ে করা হয়।
              </p>
              <div className="rounded-xl border border-[#0B4631]/20 bg-[#EAF4EF] p-3.5 space-y-1 text-xs text-[#0B4631]">
                <p className="font-bold flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="font-ui">+880 1712-345678</span>
                </p>
                <p className="font-ui">support@jamiamadrasa.edu.bd</p>
                <p>কার্যালয় সময়: শনি–বৃহস্পতি সকাল ৮:০০ – বিকাল ৫:০০</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowHelpModal(false)}
              className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#0B4631] px-4 py-2 text-xs font-semibold text-white hover:bg-[#073323]"
            >
              বন্ধ করুন (Close)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
