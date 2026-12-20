import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog } from "@/lib/prisma";
import { encryptPii, generateVerificationHash } from "@/lib/crypto";
import {
  ADMISSION_MAX_JSON_BYTES,
  assertAllowedFields,
  parseSafeJsonBody,
  verifySameOrigin,
} from "@/lib/security/request-guard";
import {
  normalizeBdPhone,
  normalizeDigits,
  validateAllAdmissionFields,
  type AdmissionFormInput,
} from "@/lib/validation/admission";
import { findDepartmentContentBySlug } from "@/lib/data/academic-content";

async function resolveDepartmentId(
  departmentIdOrSlug: string,
  departmentSlug?: string
): Promise<{ id: string; slug: string } | null> {
  const byId = await prisma.department.findUnique({
    where: { id: departmentIdOrSlug },
    select: { id: true, slug: true },
  });
  if (byId) return byId;

  const candidateSlug = departmentSlug ?? departmentIdOrSlug;
  const contentMeta = findDepartmentContentBySlug(candidateSlug);
  const candidateSlugs = contentMeta
    ? contentMeta.dbSlugs
    : [candidateSlug];

  const bySlug = await prisma.department.findFirst({
    where: { slug: { in: candidateSlugs } },
    select: { id: true, slug: true },
  });

  return bySlug;
}

async function generateNextRollNumber(attemptOffset: number): Promise<string> {
  const latest = await prisma.admissionApplication.findFirst({
    where: { rollNumber: { startsWith: "JM-1448-" } },
    orderBy: { rollNumber: "desc" },
    select: { rollNumber: true },
  });

  let baseNumber = 104;
  if (latest?.rollNumber) {
    const suffix = Number(latest.rollNumber.replace("JM-1448-", ""));
    if (!Number.isNaN(suffix) && suffix >= 100) {
      baseNumber = suffix;
    }
  }

  const nextNum = baseNumber + 1 + attemptOffset;
  return `JM-1448-${String(nextNum).padStart(4, "0")}`;
}

export async function POST(request: NextRequest) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;

  const bodyCheck = await parseSafeJsonBody(request, {
    maxBytes: ADMISSION_MAX_JSON_BYTES,
  });
  if (!bodyCheck.ok) return bodyCheck.response;

  const fieldsCheck = assertAllowedFields(bodyCheck.data, [
    "studentNameBn",
    "studentNameEn",
    "dateOfBirth",
    "birthRegOrNid",
    "departmentId",
    "departmentSlug",
    "residentialType",
    "previousMadrasa",
    "photoDataUrl",
    "guardianName",
    "guardianRelation",
    "guardianPhone",
    "presentAddress",
    "emergencyContact",
    "agreedToRules",
  ]);
  if (!fieldsCheck.ok) return fieldsCheck.response;

  const body = bodyCheck.data as Partial<AdmissionFormInput>;

  const errors = validateAllAdmissionFields(body);
  if (Object.keys(errors).length > 0) {
    return NextResponse.json(
      {
        error: "অনুগ্রহ করে সকল আবশ্যকীয় তথ্য সঠিকভাবে পূরণ করুন।",
        fieldErrors: errors,
      },
      { status: 400 }
    );
  }

  try {
    const resolvedDept = await resolveDepartmentId(
      body.departmentId!.trim(),
      body.departmentSlug
    );
    if (!resolvedDept) {
      return NextResponse.json(
        { error: "নির্বাচিত বিভাগটি ডাটাবেসে পাওয়া যায়নি। (Department not found)" },
        { status: 400 }
      );
    }

    const normalizedReg = normalizeDigits(body.birthRegOrNid!);
    const birthRegOrNidEnc = encryptPii(normalizedReg);
    const guardianPhone = normalizeBdPhone(normalizeDigits(body.guardianPhone!));
    const dateOfBirth = new Date(body.dateOfBirth!);
    const ipAddress =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;

    let createdApplication: {
      id: string;
      rollNumber: string;
      verificationHash: string;
    } | null = null;

    for (let attempt = 0; attempt < 5; attempt++) {
      const rollNumber = await generateNextRollNumber(attempt);
      const verificationHash = generateVerificationHash(
        `${rollNumber}|${resolvedDept.slug}`
      );

      try {
        createdApplication = await prisma.admissionApplication.create({
          data: {
            rollNumber,
            hijriSession: "১৪৪৮ হিজরি",
            studentNameBn: body.studentNameBn!.trim(),
            studentNameEn: body.studentNameEn!.trim().toUpperCase(),
            dateOfBirth,
            birthRegOrNidEnc,
            departmentId: resolvedDept.id,
            residentialType: body.residentialType!,
            guardianName: body.guardianName!.trim(),
            guardianPhone,
            previousMadrasa: body.previousMadrasa?.trim() || null,
            photoUrl: body.photoDataUrl || null,
            verificationHash,
            status: "PENDING_EXAM",
          },
          select: {
            id: true,
            rollNumber: true,
            verificationHash: true,
          },
        });
        break;
      } catch (err: unknown) {
        const prismaErr = err as { code?: string };
        if (prismaErr?.code === "P2002" && attempt < 4) {
          continue;
        }
        throw err;
      }
    }

    if (!createdApplication) {
      return NextResponse.json(
        { error: "রোল নম্বর তৈরিতে ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।" },
        { status: 500 }
      );
    }

    // Append-only audit log + SMS notification record (best-effort)
    await Promise.allSettled([
      prisma.auditLog.create({
        data: {
          actorId: null,
          actorRole: "PUBLIC_APPLICANT",
          action: "ADMISSION_SUBMITTED",
          targetType: "AdmissionApplication",
          targetId: createdApplication.id,
          ipAddress,
          metadata: {
            rollNumber: createdApplication.rollNumber,
            departmentSlug: resolvedDept.slug,
            residentialType: body.residentialType!,
            guardianRelation: body.guardianRelation?.trim() || null,
            presentAddress: body.presentAddress?.trim() || null,
            hasPhoto: Boolean(body.photoDataUrl),
          },
        },
      }),
      prisma.smsLog.create({
        data: {
          phone: guardianPhone,
          category: "ADMISSION_CONFIRMATION",
          message: `আসসালামু আলাইকুম। ${body.studentNameBn!.trim()}-এর ভর্তি আবেদন গৃহীত হয়েছে। রোল: ${createdApplication.rollNumber}। - জামিয়া মাদ্রাসা`,
          status: "QUEUED",
        },
      }),
    ]);

    return NextResponse.json(
      {
        rollNumber: createdApplication.rollNumber,
        verificationHash: createdApplication.verificationHash,
        status: "PENDING_EXAM",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Admission submit error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      {
        error:
          "ডাটাবেসে আবেদন সংরক্ষণে সাময়িক ত্রুটি হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।",
      },
      { status: 503 }
    );
  }
}
