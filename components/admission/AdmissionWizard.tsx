"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import {
  type AdmissionFieldErrors,
  type AdmissionFormInput,
  type ResidentialTypeValue,
  validateAllAdmissionFields,
  validateStep1,
  validateStep2,
} from "@/lib/validation/admission";

export interface AdmissionDepartmentOption {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
}

interface AdmissionWizardProps {
  departments: AdmissionDepartmentOption[];
}

const STEP_LABELS = [
  { num: "১", title: "১. শিক্ষার্থীর তথ্য", sub: "Student Info" },
  { num: "২", title: "২. অভিভাবকের তথ্য", sub: "Guardian Info" },
  { num: "৩", title: "৩. কাগজপত্র ও জমাদান", sub: "Review & Submit" },
];

async function compressPhotoToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const maxSide = 300;
        let width = img.width;
        let height = img.height;
        if (width > height && width > maxSide) {
          height = Math.round((height * maxSide) / width);
          width = maxSide;
        } else if (height >= width && height > maxSide) {
          width = Math.round((width * maxSide) / height);
          height = maxSide;
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function maskBirthReg(raw: string): string {
  const clean = raw.trim();
  if (clean.length <= 4) return clean;
  return `${"•".repeat(Math.max(4, clean.length - 4))}${clean.slice(-4)}`;
}

export function AdmissionWizard({ departments }: AdmissionWizardProps) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [errors, setErrors] = useState<AdmissionFieldErrors>({});

  const defaultDept =
    departments.find((d) => d.slug.includes("hifz")) ?? departments[0];

  const [form, setForm] = useState<AdmissionFormInput>({
    studentNameBn: "",
    studentNameEn: "",
    dateOfBirth: "",
    birthRegOrNid: "",
    departmentId: defaultDept?.id ?? "",
    departmentSlug: defaultDept?.slug ?? "",
    residentialType: "ABASHIK_BOARDING",
    previousMadrasa: "",
    photoDataUrl: "",
    guardianName: "",
    guardianRelation: "পিতা (Father)",
    guardianPhone: "",
    presentAddress: "",
    emergencyContact: "",
    agreedToRules: false,
  });

  const updateField = <K extends keyof AdmissionFormInput>(
    key: K,
    value: AdmissionFormInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (serverError) setServerError(null);
  };

  const handlePhotoFile = async (file: File | undefined) => {
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        photoDataUrl:
          "শুধুমাত্র JPG বা PNG ছবি আপলোড করুন। (Only JPG/PNG accepted)",
      }));
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        photoDataUrl:
          "ছবির সাইজ সর্বোচ্চ ২ মেগাবাইট হতে পারবে। (Maximum file size 2MB)",
      }));
      return;
    }
    try {
      const dataUrl = await compressPhotoToDataUrl(file);
      updateField("photoDataUrl", dataUrl);
    } catch {
      setErrors((prev) => ({
        ...prev,
        photoDataUrl: "ছবি প্রসেস করা যায়নি। অনুগ্রহ করে অন্য ছবি দিন।",
      }));
    }
  };

  const handleNextToStep2 = () => {
    const step1Errors = validateStep1(form);
    if (Object.keys(step1Errors).length > 0) {
      setErrors(step1Errors);
      return;
    }
    setErrors({});
    setStep(2);
    window.scrollTo({ top: 200, behavior: "smooth" });
  };

  const handleNextToStep3 = () => {
    const step2Errors = validateStep2(form);
    if (Object.keys(step2Errors).length > 0) {
      setErrors(step2Errors);
      return;
    }
    setErrors({});
    setStep(3);
    window.scrollTo({ top: 200, behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const allErrors = validateAllAdmissionFields(form);
    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      return;
    }

    setIsSubmitting(true);
    setServerError(null);

    try {
      const res = await fetch("/api/admission/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const payload = (await res.json()) as {
        rollNumber?: string;
        error?: string;
        fieldErrors?: AdmissionFieldErrors;
      };

      if (!res.ok || !payload.rollNumber) {
        if (payload.fieldErrors) {
          setErrors(payload.fieldErrors);
        }
        setServerError(
          payload.error ??
            "আবেদন দাখিল করতে সমস্যা হয়েছে। অনুগ্রহ করে তথ্যগুলো পুনরায় যাচাই করুন।"
        );
        setIsSubmitting(false);
        return;
      }

      router.push(`/admission/admit-card/${encodeURIComponent(payload.rollNumber)}`);
    } catch {
      setServerError(
        "নেটওয়ার্ক সংযোগ বিচ্ছিন্ন হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।"
      );
      setIsSubmitting(false);
    }
  };

  const selectedDept = departments.find((d) => d.id === form.departmentId);

  const stepHeader =
    step === 1
      ? {
          bn: "১ম ধাপ: শিক্ষার্থীর সাধারণ তথ্য",
          en: "Online Admission Form — Step 1 of 3",
        }
      : step === 2
        ? {
            bn: "২য় ধাপ: অভিভাবকের তথ্য ও ঠিকানা",
            en: "Online Admission Form — Step 2 of 3",
          }
        : {
            bn: "৩য় ধাপ: কাগজপত্র ও জমাদান",
            en: "Online Admission Form — Step 3 of 3",
          };

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-5 sm:p-7 md:p-8 shadow-sm">
      {/* Dynamic Step Header */}
      <div className="border-b border-[#E5E7EB] pb-4">
        <h2 className="text-xl sm:text-2xl font-bold text-[#1F2937]">
          {stepHeader.bn}
        </h2>
        <p className="mt-0.5 font-ui text-xs sm:text-sm font-medium text-[#4B5563]">
          {stepHeader.en}
        </p>

        {/* Interactive 3-Step Progress Stepper */}
        <nav aria-label="Admission progress" className="mt-6">
          <div className="relative flex items-start justify-between">
            {/* Connector Line */}
            <div
              aria-hidden="true"
              className="absolute left-[14%] right-[14%] top-4 h-[2px] bg-[#E5E7EB]"
            >
              <div
                className="h-full bg-[#0B4631] transition-all duration-300"
                style={{
                  width: step === 1 ? "0%" : step === 2 ? "50%" : "100%",
                }}
              />
            </div>

            {STEP_LABELS.map((item, idx) => {
              const stepNum = (idx + 1) as 1 | 2 | 3;
              const isCompleted = step > stepNum;
              const isCurrent = step === stepNum;
              const canJumpBack = stepNum < step;

              return (
                <button
                  key={item.title}
                  type="button"
                  disabled={!canJumpBack}
                  onClick={() => {
                    if (canJumpBack) setStep(stepNum);
                  }}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`relative z-10 flex w-1/3 flex-col items-center text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38] rounded-lg py-0.5 ${
                    canJumpBack ? "cursor-pointer" : "cursor-default"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                      isCompleted || isCurrent
                        ? "bg-[#0B4631] text-white ring-4 ring-[#EAF4EF]"
                        : "bg-[#E5E7EB] text-[#4B5563]"
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      item.num
                    )}
                  </span>
                  <span
                    className={`mt-2 text-[11px] sm:text-xs font-semibold leading-tight ${
                      isCurrent || isCompleted
                        ? "text-[#0B4631]"
                        : "text-[#4B5563]"
                    }`}
                  >
                    {item.title}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Form Body */}
      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        {/* ============================================================ */}
        {/* STEP 1: STUDENT INFORMATION                                  */}
        {/* ============================================================ */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Student Name Bangla */}
              <div>
                <label
                  htmlFor="studentNameBn"
                  className="block text-xs sm:text-sm font-semibold text-[#1F2937] mb-1.5"
                >
                  শিক্ষার্থীর নাম (বাংলায়) <span className="text-red-600">*</span>
                  <span className="block font-ui text-[11px] font-normal text-[#4B5563]">
                    Student Full Name (Bangla)
                  </span>
                </label>
                <input
                  id="studentNameBn"
                  name="studentNameBn"
                  type="text"
                  value={form.studentNameBn}
                  onChange={(e) => updateField("studentNameBn", e.target.value)}
                  placeholder="যেমন: মুহাম্মাদ আব্দুর রহমান"
                  aria-invalid={Boolean(errors.studentNameBn)}
                  className="w-full min-h-[44px] rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus:ring-2 focus:ring-[#0B4631]/20"
                />
                {errors.studentNameBn && (
                  <p className="mt-1 text-xs text-red-600">{errors.studentNameBn}</p>
                )}
              </div>

              {/* Student Name English */}
              <div>
                <label
                  htmlFor="studentNameEn"
                  className="block text-xs sm:text-sm font-semibold text-[#1F2937] mb-1.5"
                >
                  শিক্ষার্থীর নাম (ইংরেজিতে) <span className="text-red-600">*</span>
                  <span className="block font-ui text-[11px] font-normal text-[#4B5563]">
                    Student Full Name (English, CAPITALS)
                  </span>
                </label>
                <input
                  id="studentNameEn"
                  name="studentNameEn"
                  type="text"
                  value={form.studentNameEn}
                  onChange={(e) =>
                    updateField("studentNameEn", e.target.value.toUpperCase())
                  }
                  placeholder="e.g. MUHAMMAD ABDUR RAHMAN"
                  aria-invalid={Boolean(errors.studentNameEn)}
                  className="w-full min-h-[44px] rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 font-ui text-sm text-[#1F2937] placeholder:text-[#9CA3AF] uppercase focus:border-[#0B4631] focus:outline-none focus:ring-2 focus:ring-[#0B4631]/20"
                />
                {errors.studentNameEn && (
                  <p className="mt-1 text-xs text-red-600">{errors.studentNameEn}</p>
                )}
              </div>

              {/* Date of Birth */}
              <div>
                <label
                  htmlFor="dateOfBirth"
                  className="block text-xs sm:text-sm font-semibold text-[#1F2937] mb-1.5"
                >
                  জন্ম তারিখ <span className="text-red-600">*</span>{" "}
                  <span className="font-ui text-xs font-normal text-[#4B5563]">
                    / Date of Birth
                  </span>
                </label>
                <input
                  id="dateOfBirth"
                  name="dateOfBirth"
                  type="date"
                  value={form.dateOfBirth}
                  onChange={(e) => updateField("dateOfBirth", e.target.value)}
                  aria-invalid={Boolean(errors.dateOfBirth)}
                  className="w-full min-h-[44px] rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 font-ui text-sm text-[#1F2937] focus:border-[#0B4631] focus:outline-none focus:ring-2 focus:ring-[#0B4631]/20"
                />
                {errors.dateOfBirth && (
                  <p className="mt-1 text-xs text-red-600">{errors.dateOfBirth}</p>
                )}
              </div>

              {/* 17-Digit Birth Registration / NID */}
              <div>
                <label
                  htmlFor="birthRegOrNid"
                  className="block text-xs sm:text-sm font-semibold text-[#1F2937] mb-1.5"
                >
                  ১৭-ডিজিট জন্ম নিবন্ধন / এনআইডি <span className="text-red-600">*</span>
                  <span className="block font-ui text-[11px] font-normal text-[#4B5563]">
                    17-Digit Birth Registration / NID No.
                  </span>
                </label>
                <input
                  id="birthRegOrNid"
                  name="birthRegOrNid"
                  type="text"
                  inputMode="numeric"
                  value={form.birthRegOrNid}
                  onChange={(e) => updateField("birthRegOrNid", e.target.value)}
                  placeholder="১৭ সংখ্যার অনলাইন জন্ম নিবন্ধন নম্বর লিখুন"
                  aria-invalid={Boolean(errors.birthRegOrNid)}
                  className="w-full min-h-[44px] rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 font-ui text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus:ring-2 focus:ring-[#0B4631]/20"
                />
                {errors.birthRegOrNid && (
                  <p className="mt-1 text-xs text-red-600">{errors.birthRegOrNid}</p>
                )}
              </div>

              {/* Desired Department */}
              <div>
                <label
                  htmlFor="departmentId"
                  className="block text-xs sm:text-sm font-semibold text-[#1F2937] mb-1.5"
                >
                  ভর্তিচ্ছু বিভাগ <span className="text-red-600">*</span>{" "}
                  <span className="font-ui text-xs font-normal text-[#4B5563]">
                    / Desired Department
                  </span>
                </label>
                <select
                  id="departmentId"
                  name="departmentId"
                  value={form.departmentId}
                  onChange={(e) => {
                    const dept = departments.find((d) => d.id === e.target.value);
                    setForm((prev) => ({
                      ...prev,
                      departmentId: e.target.value,
                      departmentSlug: dept?.slug ?? "",
                    }));
                    if (errors.departmentId) {
                      setErrors((prev) => {
                        const next = { ...prev };
                        delete next.departmentId;
                        return next;
                      });
                    }
                  }}
                  aria-invalid={Boolean(errors.departmentId)}
                  className="w-full min-h-[44px] rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#0B4631] focus:outline-none focus:ring-2 focus:ring-[#0B4631]/20"
                >
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.nameBn} ({dept.nameEn})
                    </option>
                  ))}
                </select>
                {errors.departmentId && (
                  <p className="mt-1 text-xs text-red-600">{errors.departmentId}</p>
                )}
              </div>

              {/* Previous Madrasa Name (Optional) */}
              <div>
                <label
                  htmlFor="previousMadrasa"
                  className="block text-xs sm:text-sm font-semibold text-[#1F2937] mb-1.5"
                >
                  পূর্ববর্তী মাদ্রাসা / প্রতিষ্ঠানের নাম{" "}
                  <span className="font-ui text-[11px] font-normal text-[#4B5563]">
                    / Previous Madrasa (Optional)
                  </span>
                </label>
                <input
                  id="previousMadrasa"
                  name="previousMadrasa"
                  type="text"
                  value={form.previousMadrasa ?? ""}
                  onChange={(e) => updateField("previousMadrasa", e.target.value)}
                  placeholder="মাদ্রাসার নাম (যদি থাকে)"
                  className="w-full min-h-[44px] rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus:ring-2 focus:ring-[#0B4631]/20"
                />
              </div>
            </div>

            {/* Residential Type Radio Cards */}
            <fieldset>
              <legend className="block text-xs sm:text-sm font-semibold text-[#1F2937] mb-2">
                আবাসিক ব্যবস্থা <span className="text-red-600">*</span>{" "}
                <span className="font-ui text-xs font-normal text-[#4B5563]">
                  / Residential Type
                </span>
              </legend>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {(
                  [
                    {
                      value: "ABASHIK_BOARDING" as ResidentialTypeValue,
                      title: "আবাসিক (ছাত্রাবাস ও বোর্ডিং সুবিধা) / Abashik Boarding",
                      desc: "মাদ্রাসার ছাত্রাবাসে অবস্থান ও লিল্লাহ বোর্ডিং সুবিধা পাবেন।",
                    },
                    {
                      value: "ONABASHIK_DAY" as ResidentialTypeValue,
                      title: "অনাবাসিক (ডে স্কলার) / Day Scholar",
                      desc: "মাদ্রাসা চলাকালীন ক্লাস সম্পন্ন করে প্রতিদিন বাড়িতে ফিরে যাবেন।",
                    },
                  ] as const
                ).map((opt) => {
                  const selected = form.residentialType === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={`flex min-h-[76px] cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors focus-within:ring-2 focus-within:ring-[#C59B38] ${
                        selected
                          ? "border-[#0B4631] bg-[#EAF4EF] ring-1 ring-[#0B4631]"
                          : "border-[#E5E7EB] bg-white hover:border-[#0B4631]/40"
                      }`}
                    >
                      <input
                        type="radio"
                        name="residentialType"
                        value={opt.value}
                        checked={selected}
                        onChange={() => updateField("residentialType", opt.value)}
                        className="sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? "border-[#0B4631] bg-[#0B4631] text-white"
                            : "border-[#9CA3AF] bg-white"
                        }`}
                      >
                        {selected && <Check className="h-3 w-3" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs sm:text-[13px] font-bold text-[#1F2937] leading-snug">
                          {opt.title}
                        </span>
                        <span className="mt-1 block text-[11px] sm:text-xs text-[#4B5563]">
                          {opt.desc}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
              {errors.residentialType && (
                <p className="mt-1 text-xs text-red-600">{errors.residentialType}</p>
              )}
            </fieldset>

            {/* Passport Photo Upload Dropzone */}
            <div>
              <span className="block text-xs sm:text-sm font-semibold text-[#1F2937] mb-1.5">
                শিক্ষার্থীর পাসপোর্ট সাইজ ছবি আপলোড করুন{" "}
                <span className="font-ui text-xs font-normal text-[#4B5563]">
                  (Upload Photo — Optional)
                </span>
              </span>

              {form.photoDataUrl ? (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#0B4631]/25 bg-[#EAF4EF]/60 p-4">
                  <div className="flex items-center gap-3.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={form.photoDataUrl}
                      alt="Student passport preview"
                      className="h-20 w-16 rounded-lg border border-[#0B4631]/30 object-cover bg-white"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#0B4631] flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>ছবি সফলভাবে সংযুক্ত হয়েছে</span>
                      </p>
                      <p className="font-ui text-xs text-[#4B5563] mt-0.5">
                        Passport photo compressed &amp; ready for Admit Card
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateField("photoDataUrl", "")}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>মুছুন</span>
                  </button>
                </div>
              ) : (
                <label
                  htmlFor="studentPhotoInput"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    void handlePhotoFile(e.dataTransfer.files?.[0]);
                  }}
                  className={`flex min-h-[92px] cursor-pointer flex-col sm:flex-row items-center justify-center gap-3 rounded-xl border-2 border-dashed p-4 text-center sm:text-left transition-colors focus-within:ring-2 focus-within:ring-[#C59B38] ${
                    isDragging
                      ? "border-[#0B4631] bg-[#EAF4EF]"
                      : "border-[#CBD5E1] bg-[#F8F7F2] hover:border-[#0B4631]/60 hover:bg-[#EAF4EF]/40"
                  }`}
                >
                  <input
                    id="studentPhotoInput"
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={(e) => void handlePhotoFile(e.target.files?.[0])}
                    className="sr-only"
                  />
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white border border-[#E5E7EB] text-[#0B4631]">
                    <Upload className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-semibold text-[#1F2937]">
                      শিক্ষার্থীর পাসপোর্ট সাইজ ছবি আপলোড করুন (Upload Photo)
                    </p>
                    <p className="text-[11px] sm:text-xs text-[#4B5563] mt-0.5">
                      এখানে ফাইল ড্র্যাগ অ্যান্ড ড্রপ করুন অথবা ব্রাউজ করুন (সর্বোচ্চ 2MB, JPG/PNG, 300x300 px)
                    </p>
                  </div>
                </label>
              )}
              {errors.photoDataUrl && (
                <p className="mt-1 text-xs text-red-600">{errors.photoDataUrl}</p>
              )}
            </div>

            <button
              type="button"
              onClick={handleNextToStep2}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B4631] hover:bg-[#073323] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
            >
              <span>পরবর্তী ধাপ: অভিভাবকের তথ্য</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline font-ui text-xs text-[#F5D78E]">
                (Next Step: Guardian Information)
              </span>
            </button>
          </div>
        )}

        {/* ============================================================ */}
        {/* STEP 2: GUARDIAN INFORMATION                                 */}
        {/* ============================================================ */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="guardianName"
                  className="block text-xs sm:text-sm font-semibold text-[#1F2937] mb-1.5"
                >
                  অভিভাবকের পূর্ণ নাম <span className="text-red-600">*</span>
                  <span className="block font-ui text-[11px] font-normal text-[#4B5563]">
                    Guardian Full Name
                  </span>
                </label>
                <input
                  id="guardianName"
                  name="guardianName"
                  type="text"
                  value={form.guardianName}
                  onChange={(e) => updateField("guardianName", e.target.value)}
                  placeholder="যেমন: মাওলানা আব্দুর রহমান"
                  aria-invalid={Boolean(errors.guardianName)}
                  className="w-full min-h-[44px] rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus:ring-2 focus:ring-[#0B4631]/20"
                />
                {errors.guardianName && (
                  <p className="mt-1 text-xs text-red-600">{errors.guardianName}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="guardianRelation"
                  className="block text-xs sm:text-sm font-semibold text-[#1F2937] mb-1.5"
                >
                  শিক্ষার্থীর সাথে সম্পর্ক <span className="text-red-600">*</span>
                  <span className="block font-ui text-[11px] font-normal text-[#4B5563]">
                    Relation with Student
                  </span>
                </label>
                <select
                  id="guardianRelation"
                  name="guardianRelation"
                  value={form.guardianRelation}
                  onChange={(e) => updateField("guardianRelation", e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#0B4631] focus:outline-none focus:ring-2 focus:ring-[#0B4631]/20"
                >
                  <option value="পিতা (Father)">পিতা (Father)</option>
                  <option value="মাতা (Mother)">মাতা (Mother)</option>
                  <option value="বড় ভাই / চাচা (Elder Brother / Uncle)">
                    বড় ভাই / চাচা (Elder Brother / Uncle)
                  </option>
                  <option value="স্থানীয় অভিভাবক (Local Guardian)">
                    স্থানীয় অভিভাবক (Local Guardian)
                  </option>
                </select>
                {errors.guardianRelation && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.guardianRelation}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="guardianPhone"
                  className="block text-xs sm:text-sm font-semibold text-[#1F2937] mb-1.5"
                >
                  অভিভাবকের মোবাইল নম্বর <span className="text-red-600">*</span>
                  <span className="block font-ui text-[11px] font-normal text-[#4B5563]">
                    Guardian Mobile (+880 1XXXXXXXXX)
                  </span>
                </label>
                <input
                  id="guardianPhone"
                  name="guardianPhone"
                  type="tel"
                  inputMode="tel"
                  value={form.guardianPhone}
                  onChange={(e) => updateField("guardianPhone", e.target.value)}
                  placeholder="01712345678 বা +8801712345678"
                  aria-invalid={Boolean(errors.guardianPhone)}
                  className="w-full min-h-[44px] rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 font-ui text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus:ring-2 focus:ring-[#0B4631]/20"
                />
                <p className="mt-1 text-[11px] text-[#0B4631]">
                  ভর্তি পরীক্ষার রোল নম্বর ও জরুরি আপডেট এই নম্বরে SMS-এ পাঠানো হবে।
                </p>
                {errors.guardianPhone && (
                  <p className="mt-1 text-xs text-red-600">{errors.guardianPhone}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="emergencyContact"
                  className="block text-xs sm:text-sm font-semibold text-[#1F2937] mb-1.5"
                >
                  জরুরি যোগাযোগ নম্বর{" "}
                  <span className="font-ui text-[11px] font-normal text-[#4B5563]">
                    / Emergency Contact (Optional)
                  </span>
                </label>
                <input
                  id="emergencyContact"
                  name="emergencyContact"
                  type="tel"
                  inputMode="tel"
                  value={form.emergencyContact ?? ""}
                  onChange={(e) => updateField("emergencyContact", e.target.value)}
                  placeholder="018XXXXXXXX (ঐচ্ছিক)"
                  aria-invalid={Boolean(errors.emergencyContact)}
                  className="w-full min-h-[44px] rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 font-ui text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus:ring-2 focus:ring-[#0B4631]/20"
                />
                {errors.emergencyContact && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.emergencyContact}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="presentAddress"
                className="block text-xs sm:text-sm font-semibold text-[#1F2937] mb-1.5"
              >
                বর্তমান ঠিকানা (গ্রাম/মহল্লা, থানা, জেলা) <span className="text-red-600">*</span>
                <span className="block font-ui text-[11px] font-normal text-[#4B5563]">
                  Present Address
                </span>
              </label>
              <textarea
                id="presentAddress"
                name="presentAddress"
                rows={3}
                value={form.presentAddress}
                onChange={(e) => updateField("presentAddress", e.target.value)}
                placeholder="গ্রাম/বাড়ি নং, ডাকঘর, থানা, জেলা"
                aria-invalid={Boolean(errors.presentAddress)}
                className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#0B4631] focus:outline-none focus:ring-2 focus:ring-[#0B4631]/20"
              />
              {errors.presentAddress && (
                <p className="mt-1 text-xs text-red-600">{errors.presentAddress}</p>
              )}
            </div>

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F8F7F2] hover:bg-[#EAF4EF] px-5 py-2.5 text-sm font-semibold text-[#1F2937] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>পূর্ববর্তী ধাপ</span>
              </button>

              <button
                type="button"
                onClick={handleNextToStep3}
                className="inline-flex min-h-[46px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-lg bg-[#0B4631] hover:bg-[#073323] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
              >
                <span>পরবর্তী ধাপ: কাগজপত্র ও জমাদান</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* STEP 3: REVIEW, DECLARATION & SUBMIT                         */}
        {/* ============================================================ */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F7F2] p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
                <div>
                  <h3 className="text-base font-bold text-[#0B4631]">
                    আবেদনের তথ্য পর্যালোচনা (Application Summary)
                  </h3>
                  <p className="text-xs text-[#4B5563] mt-0.5">
                    জমা দেওয়ার আগে সকল তথ্য সঠিকভাবে যাচাই করে নিন।
                  </p>
                </div>
                {form.photoDataUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.photoDataUrl}
                    alt="Applicant photo"
                    className="h-20 w-16 rounded-lg border border-[#0B4631]/30 object-cover bg-white shrink-0"
                  />
                )}
              </div>

              <dl className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 sm:text-sm">
                <div>
                  <dt className="text-[#4B5563]">শিক্ষার্থীর নাম (বাংলা)</dt>
                  <dd className="font-semibold text-[#1F2937] mt-0.5">
                    {form.studentNameBn}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#4B5563]">Student Name (English)</dt>
                  <dd className="font-ui font-semibold text-[#1F2937] mt-0.5">
                    {form.studentNameEn}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#4B5563]">জন্ম তারিখ ও নিবন্ধন</dt>
                  <dd className="font-ui font-semibold text-[#1F2937] mt-0.5">
                    {form.dateOfBirth} • {maskBirthReg(form.birthRegOrNid)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#4B5563]">ভর্তিচ্ছু বিভাগ</dt>
                  <dd className="font-semibold text-[#0B4631] mt-0.5">
                    {selectedDept
                      ? `${selectedDept.nameBn} (${selectedDept.nameEn})`
                      : "নির্বাচিত বিভাগ"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#4B5563]">আবাসিক ব্যবস্থা</dt>
                  <dd className="font-semibold text-[#1F2937] mt-0.5">
                    {form.residentialType === "ABASHIK_BOARDING"
                      ? "আবাসিক (Abashik Boarding)"
                      : "অনাবাসিক (Day Scholar)"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#4B5563]">অভিভাবক ও মোবাইল</dt>
                  <dd className="font-semibold text-[#1F2937] mt-0.5">
                    {form.guardianName} ({form.guardianRelation}) •{" "}
                    <span className="font-ui">{form.guardianPhone}</span>
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[#4B5563]">বর্তমান ঠিকানা</dt>
                  <dd className="font-medium text-[#1F2937] mt-0.5">
                    {form.presentAddress}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Shariah & Institutional Declaration */}
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#C59B38]/40 bg-[#FDF8E8] p-4 focus-within:ring-2 focus-within:ring-[#C59B38]">
              <input
                type="checkbox"
                checked={form.agreedToRules}
                onChange={(e) => updateField("agreedToRules", e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-[#0B4631] text-[#0B4631] accent-[#0B4631]"
              />
              <span className="text-xs sm:text-sm leading-relaxed text-[#1F2937]">
                <strong className="text-[#0B4631]">অঙ্গীকারনামা:</strong> আমি
                জামিয়া মাদ্রাসার সকল নিয়মাবলি মেনে চলতে অঙ্গীকারাবদ্ধ এবং প্রদত্ত
                সকল তথ্য সম্পূর্ণ সত্য ও নির্ভুল মর্মে নিশ্চিত করছি।
              </span>
            </label>
            {errors.agreedToRules && (
              <p className="text-xs text-red-600">{errors.agreedToRules}</p>
            )}

            {serverError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs sm:text-sm text-red-800"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{serverError}</span>
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setStep(2)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F8F7F2] hover:bg-[#EAF4EF] px-5 py-2.5 text-sm font-semibold text-[#1F2937] transition-colors cursor-pointer disabled:opacity-50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>পূর্ববর্তী ধাপ</span>
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#0B4631] hover:bg-[#073323] px-6 py-3 text-sm font-semibold text-[#F5D78E] shadow-sm transition-colors cursor-pointer disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38]"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>আবেদন দাখিল হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <span>আবেদন দাখিল ও প্রবেশপত্র ডাউনলোড করুন</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
