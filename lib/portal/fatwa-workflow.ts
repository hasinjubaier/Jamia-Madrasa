import type { FatwaStatusValue } from "@/lib/darul-ifta/serializer";

export type FatwaWorkflowAction =
  | "SUBMIT_DRAFT"
  | "REQUEST_REVISION"
  | "PUBLISH_WITH_SEAL";

export interface EvaluateFatwaWorkflowInput {
  currentStatus: FatwaStatusValue | string;
  action: FatwaWorkflowAction;
  actorRole: string;
  actorUserId: string;
  makerId?: string | null;
  hasAnswerBody?: boolean;
  hasArabicHawala?: boolean;
  hasRevisionNote?: boolean;
}

export interface EvaluateFatwaWorkflowResult {
  allowed: boolean;
  nextStatus?: FatwaStatusValue;
  code?:
    | "ROLE_FORBIDDEN"
    | "SELF_SEAL_FORBIDDEN"
    | "ALREADY_PUBLISHED"
    | "INVALID_STATE_TRANSITION"
    | "MISSING_REQUIRED_FIELDS";
  httpStatus?: 400 | 403 | 409;
  error?: string;
}

export interface FatwaStatusUiMeta {
  status: FatwaStatusValue;
  labelBn: string;
  labelEn: string;
  badgeClasses: string;
  step: 1 | 2 | 3;
}

const FATWA_STATUS_UI_MAP: Record<FatwaStatusValue, FatwaStatusUiMeta> = {
  INCOMING_QUESTION: {
    status: "INCOMING_QUESTION",
    labelBn: "নতুন প্রশ্ন",
    labelEn: "Incoming",
    badgeClasses: "bg-[#FDF8E8] text-[#8A691B] border border-[#C59B38]/40",
    step: 1,
  },
  REVISION_REQUESTED: {
    status: "REVISION_REQUESTED",
    labelBn: "সংশোধন প্রয়োজন",
    labelEn: "Revision Requested",
    badgeClasses: "bg-amber-50 text-amber-800 border border-amber-300",
    step: 1,
  },
  DRAFTED_BY_MUFTI_SANI: {
    status: "DRAFTED_BY_MUFTI_SANI",
    labelBn: "খসড়া প্রস্তুত (Mufti Sani)",
    labelEn: "Awaiting Seal",
    badgeClasses: "bg-[#EAF4EF] text-[#0B4631] border border-[#0B4631]/25",
    step: 2,
  },
  PUBLISHED_WITH_SEAL: {
    status: "PUBLISHED_WITH_SEAL",
    labelBn: "প্রকাশিত ✓",
    labelEn: "Published with Seal",
    badgeClasses: "bg-[#0B4631] text-white border border-[#0B4631]",
    step: 3,
  },
};

export function getFatwaStatusUiMeta(status: string): FatwaStatusUiMeta {
  const upper = String(status ?? "")
    .trim()
    .toUpperCase() as FatwaStatusValue;
  return FATWA_STATUS_UI_MAP[upper] ?? FATWA_STATUS_UI_MAP.INCOMING_QUESTION;
}

/**
 * Pure Maker-Checker state machine for Darul Ifta fatwa lifecycle:
 * 1. INCOMING_QUESTION | REVISION_REQUESTED --(MUFTI_SANI SUBMIT_DRAFT)--> DRAFTED_BY_MUFTI_SANI
 * 2. DRAFTED_BY_MUFTI_SANI --(CHIEF_MUFTI REQUEST_REVISION + note)--> REVISION_REQUESTED
 * 3. DRAFTED_BY_MUFTI_SANI --(CHIEF_MUFTI PUBLISH_WITH_SEAL, checkerId !== makerId)--> PUBLISHED_WITH_SEAL
 * 4. PUBLISHED_WITH_SEAL is strictly immutable against further workflow edits.
 */
export function evaluateFatwaWorkflowTransition(
  input: EvaluateFatwaWorkflowInput
): EvaluateFatwaWorkflowResult {
  const status = String(input.currentStatus ?? "")
    .trim()
    .toUpperCase() as FatwaStatusValue;
  const role = String(input.actorRole ?? "")
    .trim()
    .toUpperCase();

  if (status === "PUBLISHED_WITH_SEAL") {
    return {
      allowed: false,
      code: "ALREADY_PUBLISHED",
      httpStatus: 409,
      error:
        "প্রধান মুফতির সিলমোহরসহ প্রকাশিত ফতোয়া পরিবর্তন বা পুনরায় অনুমোদনযোগ্য নয়। (Already sealed & published)",
    };
  }

  if (input.action === "SUBMIT_DRAFT") {
    if (role !== "MUFTI_SANI") {
      return {
        allowed: false,
        code: "ROLE_FORBIDDEN",
        httpStatus: 403,
        error:
          "কেবল মুফতিয়ে সানী প্রাথমিক শরয়ী খসড়া জমা দিতে পারবেন। (Forbidden role)",
      };
    }

    if (status !== "INCOMING_QUESTION" && status !== "REVISION_REQUESTED") {
      return {
        allowed: false,
        code: "INVALID_STATE_TRANSITION",
        httpStatus: 409,
        error:
          "বর্তমান অবস্থায় এই ফতোয়ায় খসড়া জমা দেওয়া যাবে না। (Invalid status for draft)",
      };
    }

    if (!input.hasAnswerBody || !input.hasArabicHawala) {
      return {
        allowed: false,
        code: "MISSING_REQUIRED_FIELDS",
        httpStatus: 400,
        error:
          "বাংলা শরয়ী সমাধান এবং আরবি কিতাবের হাওয়ালা উভয়ই প্রদান করা আবশ্যক।",
      };
    }

    return {
      allowed: true,
      nextStatus: "DRAFTED_BY_MUFTI_SANI",
    };
  }

  // Review actions (REQUEST_REVISION & PUBLISH_WITH_SEAL) — STRICTLY CHIEF_MUFTI ONLY
  if (role !== "CHIEF_MUFTI") {
    return {
      allowed: false,
      code: "ROLE_FORBIDDEN",
      httpStatus: 403,
      error:
        "ফতোয়ায় সংশোধন নির্দেশ বা ডিজিটাল সিল প্রদান কেবল প্রধান মুফতির (Chief Mufti) এখতিয়ার। (Forbidden)",
    };
  }

  // Enforce Maker-Checker non-self-seal before state transition
  if (input.makerId && input.actorUserId && input.makerId === input.actorUserId) {
    return {
      allowed: false,
      code: "SELF_SEAL_FORBIDDEN",
      httpStatus: 403,
      error:
        "মেকার-চেকার নীতিমালা অনুযায়ী নিজের লিখিত খসড়ায় প্রধান মুফতি নিজেই সিল প্রদান করতে পারবেন না। (Maker-Checker violation)",
    };
  }

  if (status !== "DRAFTED_BY_MUFTI_SANI") {
    return {
      allowed: false,
      code: "INVALID_STATE_TRANSITION",
      httpStatus: 409,
      error:
        "প্রধান মুফতির পর্যালোচনার আগে অবশ্যই মুফতিয়ে সানী কর্তৃক খসড়া প্রস্তুত থাকতে হবে। (Draft required before review)",
    };
  }

  if (input.action === "REQUEST_REVISION") {
    if (!input.hasRevisionNote) {
      return {
        allowed: false,
        code: "MISSING_REQUIRED_FIELDS",
        httpStatus: 400,
        error:
          "সংশোধনের জন্য ফেরত পাঠাতে সুনির্দিষ্ট কারণ বা নোট লেখা আবশ্যক। (Revision note required)",
      };
    }
    return {
      allowed: true,
      nextStatus: "REVISION_REQUESTED",
    };
  }

  // PUBLISH_WITH_SEAL
  if (!input.hasAnswerBody || !input.hasArabicHawala) {
    return {
      allowed: false,
      code: "MISSING_REQUIRED_FIELDS",
      httpStatus: 400,
      error:
        "প্রকাশ ও সিলমোহরের জন্য পূর্ণাঙ্গ বাংলা উত্তর এবং আরবি কিতাবের হাওয়ালা থাকা আবশ্যক।",
    };
  }

  return {
    allowed: true,
    nextStatus: "PUBLISHED_WITH_SEAL",
  };
}
