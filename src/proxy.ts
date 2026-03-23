import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const authToken = request.cookies.get("auth_token");
  const { pathname } = request.nextUrl;

  const isAuthRoute = pathname === "/" || pathname === "/register";

  if (!authToken && !isAuthRoute) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (authToken && isAuthRoute) {
    return NextResponse.redirect(new URL("/c", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
