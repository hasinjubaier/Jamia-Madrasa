"use client";

import React, { useRef } from "react";
import { normalizeOtpInput } from "@/lib/validation/auth";

interface OtpPinInputProps {
  value: string;
  onChange: (nextOtp: string) => void;
  disabled?: boolean;
}

export function OtpPinInput({
  value,
  onChange,
  disabled = false,
}: OtpPinInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? "");

  function updateAt(index: number, char: string) {
    const arr = [...digits];
    arr[index] = char;
    onChange(arr.join("").slice(0, 6));
  }

  function handleChange(index: number, e: React.ChangeEvent<HTMLInputElement>) {
    if (disabled) return;
    const raw = normalizeOtpInput(e.target.value);
    if (!raw) {
      updateAt(index, "");
      return;
    }

    // Handle multi-char input (e.g. mobile SMS autofill)
    if (raw.length > 1) {
      const next = raw.slice(0, 6);
      onChange(next);
      const focusIdx = Math.min(5, next.length - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    updateAt(index, raw);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (disabled) return;
    if (e.key === "Backspace") {
      if (digits[index]) {
        e.preventDefault();
        updateAt(index, "");
      } else if (index > 0) {
        e.preventDefault();
        updateAt(index - 1, "");
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    if (disabled) return;
    const pasted = normalizeOtpInput(e.clipboardData.getData("text"));
    if (pasted.length > 0) {
      e.preventDefault();
      const clipped = pasted.slice(0, 6);
      onChange(clipped);
      const focusIdx = Math.min(5, Math.max(0, clipped.length - 1));
      inputRefs.current[focusIdx]?.focus();
    }
  }

  return (
    <div
      role="group"
      aria-label="6-digit 2FA OTP code boxes"
      className="grid grid-cols-6 gap-2 sm:gap-2.5"
    >
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputRefs.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={idx === 0 ? "one-time-code" : "off"}
          aria-label={`OTP digit ${idx + 1} of 6`}
          maxLength={6}
          disabled={disabled}
          value={digit}
          onChange={(e) => handleChange(idx, e)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={handlePaste}
          className={`min-h-[46px] h-12 sm:h-13 w-full rounded-lg border text-center font-ui text-lg font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B38] ${
            disabled
              ? "border-[#E5E7EB] bg-[#F8F7F2] text-[#9CA3AF] cursor-not-allowed"
              : digit
                ? "border-[#0B4631] bg-white text-[#0B4631]"
                : "border-[#E5E7EB] bg-white text-[#1F2937] focus:border-[#0B4631]"
          }`}
        />
      ))}
    </div>
  );
}
