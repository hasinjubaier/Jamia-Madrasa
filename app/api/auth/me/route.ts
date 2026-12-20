import { NextRequest, NextResponse } from "next/server";
import prisma, { formatSafeDbErrorLog, withDbRetry } from "@/lib/prisma";
import { serializeSessionUser } from "@/lib/auth/serializer";
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth/session-edge";

export async function GET(request: NextRequest) {
  const rawToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const payload = await verifySessionToken(rawToken);

  if (!payload) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const user = await withDbRetry(() =>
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

    if (!user || !user.isActive) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return NextResponse.json(
      {
        ok: true,
        user: serializeSessionUser(user),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Auth me lookup error:", formatSafeDbErrorLog(error));
    return NextResponse.json(
      { error: "Unable to verify session" },
      { status: 503 }
    );
  }
}
