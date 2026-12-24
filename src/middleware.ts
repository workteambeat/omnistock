import { NextResponse, type NextRequest } from "next/server";
import { generateRequestId } from "@/lib/observability/request-id";

const COOKIE = "omnistock_session";

function isPublic(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/health" ||
    pathname === "/metrics" ||
    pathname.startsWith("/api/auth/") ||
    pathname.startsWith("/api/health") ||
    pathname.startsWith("/_next/") ||
    pathname === "/favicon.ico"
  );
}

export function middleware(request: NextRequest) {
  const requestId = request.headers.get("x-request-id") || generateRequestId();
  const response = NextResponse.next();

  response.headers.set("x-request-id", requestId);

  if (isPublic(request.nextUrl.pathname)) return response;

  if (!request.cookies.has(COOKIE)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};