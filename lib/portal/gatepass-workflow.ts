export type GatepassStatusValue = "PENDING" | "APPROVED" | "REJECTED";
export type GatepassDecisionAction = "APPROVE" | "REJECT";

export interface GatepassStatusMeta {
  status: GatepassStatusValue;
  labelBn: string;
  labelEn: string;
  combinedLabel: string;
  badgeClasses: string;
}

const GATEPASS_STATUS_META: Record<GatepassStatusValue, GatepassStatusMeta> = {
  PENDING: {
    status: "PENDING",
    labelBn: "অপেক্ষমাণ",
    labelEn: "Pending",
    combinedLabel: "অপেক্ষমাণ / Pending",
    badgeClasses: "bg-[#FDF8E8] text-[#8A691B] border border-[#C59B38]/40",
  },
  APPROVED: {
    status: "APPROVED",
    labelBn: "অনুমোদিত",
    labelEn: "Approved",
    combinedLabel: "অনুমোদিত / Approved",
    badgeClasses: "bg-[#EAF4EF] text-[#0B4631] border border-[#0B4631]/20",
  },
  REJECTED: {
    status: "REJECTED",
    labelBn: "বাতিল",
    labelEn: "Rejected",
    combinedLabel: "বাতিল / Rejected",
    badgeClasses: "bg-red-50 text-red-700 border border-red-200",
  },
};

export function getGatepassStatusMeta(status: string): GatepassStatusMeta {
  const upper = String(status ?? "")
    .trim()
    .toUpperCase() as GatepassStatusValue;
  return GATEPASS_STATUS_META[upper] ?? GATEPASS_STATUS_META.PENDING;
}

export interface EvaluateGatepassDecisionInput {
  currentStatus: GatepassStatusValue | string;
  action: GatepassDecisionAction;
  makerUserId?: string | null;
  checkerUserId: string;
  makerName?: string | null;
  checkerName?: string | null;
}

export interface EvaluateGatepassDecisionResult {
  allowed: boolean;
  nextStatus?: "APPROVED" | "REJECTED";
  code?:
    | "INVALID_ACTION"
    | "ALREADY_FINALIZED"
    | "SELF_APPROVAL_FORBIDDEN";
  httpStatus?: 400 | 403 | 409;
  error?: string;
}

/**
 * Checks whether the current checker is the original maker of a GatepassRequest.
 */
export function isGatepassMakerSameAsChecker(params: {
  makerUserId?: string | null;
  checkerUserId: string;
  makerName?: string | null;
  checkerName?: string | null;
}): boolean {
  if (
    params.makerUserId &&
    params.checkerUserId &&
    params.makerUserId === params.checkerUserId
  ) {
    return true;
  }

  const normMaker = params.makerName?.trim().toLowerCase() ?? "";
  const normChecker = params.checkerName?.trim().toLowerCase() ?? "";
  if (normMaker && normChecker && normMaker === normChecker) {
    return true;
  }

  return false;
}

/**
 * Pure Maker-Checker state transition guard for Gatepass requests:
 * - Strictly enforces PENDING -> APPROVED | REJECTED only.
 * - Strictly forbids Maker-Checker self-approval/self-rejection (403).
 * - Strictly forbids re-deciding already finalized requests (409).
 */
export function evaluateGatepassDecision(
  input: EvaluateGatepassDecisionInput
): EvaluateGatepassDecisionResult {
  if (input.action !== "APPROVE" && input.action !== "REJECT") {
    return {
      allowed: false,
      code: "INVALID_ACTION",
      httpStatus: 400,
      error: "অবৈধ গেটপাস সিদ্ধান্ত অ্যাকশন।",
    };
  }

  const normalizedStatus = String(input.currentStatus ?? "")
    .trim()
    .toUpperCase();

  if (normalizedStatus !== "PENDING") {
    return {
      allowed: false,
      code: "ALREADY_FINALIZED",
      httpStatus: 409,
      error:
        "এই গেটপাস আবেদনের ওপর ইতোমধ্যে চূড়ান্ত সিদ্ধান্ত গৃহীত হয়েছে। (Already finalized)",
    };
  }

  if (
    isGatepassMakerSameAsChecker({
      makerUserId: input.makerUserId,
      checkerUserId: input.checkerUserId,
      makerName: input.makerName,
      checkerName: input.checkerName,
    })
  ) {
    return {
      allowed: false,
      code: "SELF_APPROVAL_FORBIDDEN",
      httpStatus: 403,
      error:
        "মেকার-চেকার নীতিমালা অনুযায়ী আবেদনকারী নিজেই অনুমোদন বা বাতিল করতে পারবেন না। (Maker-Checker violation)",
    };
  }

  return {
    allowed: true,
    nextStatus: input.action === "APPROVE" ? "APPROVED" : "REJECTED",
  };
}
