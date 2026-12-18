"use client";

import React, { useState } from "react";
import { CheckCircle2, Loader2, Mail, MessageSquare } from "lucide-react";
import { toBanglaDigits } from "@/lib/hijri";
import {
  CONTACT_DEPARTMENTS,
  CONTACT_MESSAGE_MAX_WORDS,
  validateContactInquiry,
} from "@/lib/validation/contact";
import { countMultilingualWords } from "@/lib/validation/darul-ifta";

interface SentSuccessState {
  referenceCode: string;
  departmentLabelBn: string;
}

export function ContactInquiryForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState<string>(CONTACT_DEPARTMENTS[0].key);
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<SentSuccessState | null>(null);

  const wordCount = countMultilingualWords(message);
  const isOverLimit = wordCount > CONTACT_MESSAGE_MAX_WORDS;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isSubmitting) return;

    setSubmitError(null);
    const validation = validateContactInquiry({
      name,
      phone,
      email,
      department,
      message,
      honeypot: website,
    });

    if (!validation.valid) {
      setFieldErrors(validation.errors as Record<string, string>);
      if (validation.isBotSpam) {
        setSubmitError("অনুরোধটি প্রক্রিয়াকরণ করা সম্ভব হয়নি।");
      }
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email,
          department,
          message,
          website,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        fieldErrors?: Record<string, string>;
        referenceCode?: string;
        departmentLabelBn?: string;
      };

      if (!res.ok || !json.ok || !json.referenceCode) {
        if (json.fieldErrors) setFieldErrors(json.fieldErrors);
        setSubmitError(
          json.error ?? "বার্তা পাঠাতে সমস্যা হয়েছে; পুনরায় চেষ্টা করুন।"
        );
      } else {
        setSubmitted({
          referenceCode: json.referenceCode,
          departmentLabelBn: json.departmentLabelBn ?? "",
        });
        setName("");
        setPhone("");
        setEmail("");
        setMessage("");
      }
    } catch {
      setSubmitError("সার্ভারের সাথে সংযোগ বিচ্ছিন্ন হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      aria-label="Send Direct Inquiry"
      className="rounded-xl border border-[#E5E7EB] border-t-4 border-t-[#C59B38] bg-white p-5 sm:p-6 shadow-sm"
    >
      <div className="mb-4 flex items-center gap-2 border-b border-[#E5E7EB] pb-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF8E8] text-[#8A691B]">
          <MessageSquare className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#1F2937]">
            সরাসরি বার্তা পাঠান •{" "}
            <span className="font-ui text-sm sm:text-base font-semibold text-[#0B4631]">
              Send Direct Inquiry
            </span>
          </h2>
          <p className="text-xs text-[#4B5563]">
            যেকোনো জিজ্ঞাসা বা পরামর্শের জন্য আমাদের সরাসরি লিখুন
          </p>
        </div>
      </div>

      {submitted ? (
        <div className="space-y-4 rounded-xl border border-[#0B4631]/20 bg-[#EAF4EF] p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-6 w-6 shrink-0 text-[#0B4631]"
              aria-hidden="true"
            />
            <div>
              <h3 className="text-base font-bold text-[#0B4631]">
                আপনার বার্তা সফলভাবে গৃহীত হয়েছে!
              </h3>
              <p className="mt-0.5 text-xs text-[#4B5563]">
                সংশ্লিষ্ট বিভাগ: {submitted.departmentLabelBn}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-[#C59B38]/40 bg-white p-3.5 text-center">
            <p className="text-xs text-[#4B5563]">রেফারেন্স নম্বর (Reference ID):</p>
            <p className="mt-1 font-ui text-lg font-bold tracking-wider text-[#0B4631]">
              {submitted.referenceCode}
            </p>
          </div>

          <p className="text-xs leading-relaxed text-[#0B4631]">
            আপনার মোবাইলে নিশ্চিতকরণ SMS পাঠানো হয়েছে। আমাদের দায়িত্বশীল বিভাগ দ্রুত যোগাযোগ করবে।
          </p>

          <button
            type="button"
            onClick={() => setSubmitted(null)}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#0B4631] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#073323]"
          >
            আরও একটি বার্তা পাঠান
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          {/* Hidden Accessible-Safe Honeypot Field */}
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="contact-website-hp">Website</label>
            <input
              id="contact-website-hp"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="contact-name"
                className="mb-1 block text-xs font-semibold text-[#4B5563]"
              >
                আপনার নাম / <span className="font-ui">Your Name *</span>
              </label>
              <input
                id="contact-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="যেমন: মুহাম্মাদ আব্দুল্লাহ"
                className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs sm:text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
              />
              {fieldErrors.name && (
                <p className="mt-1 text-[11px] text-red-600">{fieldErrors.name}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="contact-phone"
                className="mb-1 block text-xs font-semibold text-[#4B5563]"
              >
                মোবাইল নম্বর / <span className="font-ui">Mobile Number *</span>
              </label>
              <input
                id="contact-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+880 1712-345678"
                className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 font-ui text-xs sm:text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
              />
              {fieldErrors.phone && (
                <p className="mt-1 text-[11px] text-red-600">{fieldErrors.phone}</p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="contact-email"
              className="mb-1 block text-xs font-semibold text-[#4B5563]"
            >
              ইমেইল (ঐচ্ছিক) /{" "}
              <span className="font-ui">Email Address (Optional)</span>
            </label>
            <input
              id="contact-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@email.com"
              className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 font-ui text-xs sm:text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-[11px] text-red-600">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="contact-department"
              className="mb-1 block text-xs font-semibold text-[#4B5563]"
            >
              বিভাগ / বিষয় / <span className="font-ui">Inquiry Department *</span>
            </label>
            <select
              id="contact-department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs sm:text-sm font-medium text-[#1F2937] focus:border-[#0B4631] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
            >
              {CONTACT_DEPARTMENTS.map((dept) => (
                <option key={dept.key} value={dept.key}>
                  {dept.labelBn} ({dept.labelEn})
                </option>
              ))}
            </select>
            {fieldErrors.department && (
              <p className="mt-1 text-[11px] text-red-600">
                {fieldErrors.department}
              </p>
            )}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label
                htmlFor="contact-message"
                className="text-xs font-semibold text-[#4B5563]"
              >
                বিস্তারিত বার্তা / <span className="font-ui">Message Details *</span>
              </label>
              <span
                className={`font-ui text-[11px] font-semibold ${
                  isOverLimit ? "text-red-600" : "text-[#4B5563]"
                }`}
              >
                {toBanglaDigits(wordCount)} / ৫০০ শব্দ
              </span>
            </div>
            <textarea
              id="contact-message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="আপনার বার্তা বা প্রশ্নটি বিস্তারিত লিখুন (সর্বোচ্চ ৫০০ শব্দ)..."
              className="w-full rounded-lg border border-[#E5E7EB] bg-white p-3 text-xs sm:text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
            />
            {fieldErrors.message && (
              <p className="mt-1 text-[11px] text-red-600">
                {fieldErrors.message}
              </p>
            )}
          </div>

          {submitError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {submitError}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting || isOverLimit}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B4631] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#073323] disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>বার্তা পাঠানো হচ্ছে...</span>
              </>
            ) : (
              <>
                <span>বার্তা পাঠান →</span>
                <span className="font-ui text-xs opacity-90">(Send Message)</span>
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
              </>
            )}
          </button>
        </form>
      )}
    </section>
  );
}
