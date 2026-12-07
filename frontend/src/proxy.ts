import { NextRequest, NextResponse } from "next/server";
import { fetchBackend } from "@/lib/backend-api";
import { refreshCookie, sessionCookie, sessionCookieOptions, tokenMaxAge } from "@/lib/session-cookies";

export async function proxy(request: NextRequest) {
  const refreshToken = request.cookies.get(refreshCookie)?.value;
  const accessToken = request.cookies.get(sessionCookie)?.value;
  if (!refreshToken || tokenMaxAge(accessToken) > 15) return NextResponse.next();
  if (request.nextUrl.pathname === "/login" && request.method === "POST") return NextResponse.next();

  const response = await fetchBackend("/auth/refresh-token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  }).catch(() => null);
  if (response?.status === 401 || response?.status === 400) {
    request.cookies.delete(sessionCookie);
    request.cookies.delete(refreshCookie);
    const next = forward(request);
    next.cookies.set(sessionCookie, "", sessionCookieOptions(0));
    next.cookies.set(refreshCookie, "", sessionCookieOptions(0));
    return next;
  }
  if (!response?.ok) return NextResponse.next();

  const tokens = await response.json().catch(() => null);
  const token: unknown = tokens?.accessToken;
  if (typeof token !== "string") return NextResponse.next();
  const maxAge = tokenMaxAge(token);
  if (!maxAge) return NextResponse.next();

  request.cookies.set(sessionCookie, token);
  const next = forward(request);
  next.cookies.set(sessionCookie, token, sessionCookieOptions(maxAge));
  return next;
}

function forward(request: NextRequest) {
  const response = NextResponse.next({ request: { headers: request.headers } });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|brand/).*)"],
};
