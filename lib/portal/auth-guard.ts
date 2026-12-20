import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog, withDbRetry } from "@/lib/prisma";
import type { SchemaRole } from "@/lib/auth/rbac-rules";
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth/session-edge";

export interface AuthenticatedApiUser {
  id: string;
  name: string;
  phone: string;
  role: SchemaRole;
  isActive: boolean;
}

export const ACADEMIC_OPS_ROLES: readonly SchemaRole[] = [
  "HIFZ_USTAD",
  "NAZIM_E_TALIMAT",
  "MUHTAMIM",
] as const;

export function isAcademicOpsRole(role: string | null | undefined): boolean {
  if (!role) return false;
  return (ACADEMIC_OPS_ROLES as readonly string[]).includes(role);
}

export type PortalApiAuthResult =
  | { ok: true; user: AuthenticatedApiUser }
  | { ok: false; response: NextResponse };

/**
 * Verifies the signed `HttpOnly` session cookie AND confirms active DB user state
 * and allowed role membership before any `/api/portal/*` read or mutation executes.
 */
export async function requireApiPortalRoles(
  request: NextRequest,
  allowedRoles: readonly SchemaRole[]
): Promise<PortalApiAuthResult> {
  const rawToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const payload = await verifySessionToken(rawToken);

  if (!payload) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "অননুমোদিত প্রবেশ। অনুগ্রহ করে লগইন করুন। (Unauthorized)" },
        { status: 401 }
      ),
    };
  }

  try {
    const dbUser = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { id: payload.userId },
        select: {
          id: true,
          name: true,
          phone: true,
          role: true,
          isActive: true,
        },
      })
    );

    if (!dbUser || !dbUser.isActive) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "ব্যবহারকারীর সেশন সক্রিয় নয়। (Unauthorized)" },
          { status: 401 }
        ),
      };
    }

    if (!(allowedRoles as readonly string[]).includes(dbUser.role)) {
      return {
        ok: false,
        response: NextResponse.json(
          {
            error:
              "এই কার্যক্রম পরিচালনার অনুমতি আপনার রোলে নেই। (Forbidden)",
          },
          { status: 403 }
        ),
      };
    }

    return {
      ok: true,
      user: {
        id: dbUser.id,
        name: dbUser.name,
        phone: dbUser.phone,
        role: dbUser.role as SchemaRole,
        isActive: dbUser.isActive,
      },
    };
  } catch (error) {
    console.error("Portal API auth check error:", formatSafeDbErrorLog(error));
    return {
      ok: false,
      response: NextResponse.json(
        { error: "সেশন যাচাই করতে সাময়িক সমস্যা হচ্ছে।" },
        { status: 503 }
      ),
    };
  }
}
