import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  buildClearedCookieOptions,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth/session-edge";
import { verifySameOrigin } from "@/lib/security/request-guard";

export async function POST(request: NextRequest) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) return originCheck.response;
  const rawToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(rawToken);

  if (session) {
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
    await prisma.auditLog
      .create({
        data: {
          actorId: session.userId,
          actorRole: session.role,
          action: "LOGOUT",
          targetType: "User",
          targetId: session.userId,
          ipAddress: clientIp,
          metadata: { portalPath: session.portalPath },
        },
      })
      .catch(() => {});
  }

  const response = NextResponse.json({ ok: true }, { status: 200 });
  response.cookies.set(SESSION_COOKIE_NAME, "", buildClearedCookieOptions());
  return response;
}
