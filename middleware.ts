import { NextRequest, NextResponse } from "next/server";
import {
  getPortalPathForRole,
  isRoleAuthorizedForPath,
  resolveSafeNextRedirect,
} from "@/lib/auth/rbac-rules";
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth/session-edge";

export async function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const rawToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(rawToken);

  if (pathname.startsWith("/portal")) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const ownPortal = getPortalPathForRole(session.role);
    if (!ownPortal) {
      const loginUrl = new URL("/login", request.url);
      return NextResponse.redirect(loginUrl);
    }

    if (pathname === "/portal" || pathname === "/portal/") {
      return NextResponse.redirect(new URL(ownPortal, request.url));
    }

    if (!isRoleAuthorizedForPath(session.role, pathname)) {
      return NextResponse.redirect(new URL(ownPortal, request.url));
    }

    return NextResponse.next();
  }

  if (pathname === "/login" && session) {
    const dest = resolveSafeNextRedirect(searchParams.get("next"), session.role);
    return NextResponse.redirect(new URL(dest, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/portal/:path*", "/login"],
};
