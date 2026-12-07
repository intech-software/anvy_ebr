import { NextRequest, NextResponse } from "next/server";
import { fetchBackend } from "@/lib/backend-api";
import { accessTokenCookie, authCookieOptions, legacyAccessCookie, legacyRefreshCookie, refreshTokenCookie, tokenMaxAge } from "@/lib/auth-cookies";

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/login" && request.method === "POST") return NextResponse.next();

  const cookies = request.cookies;
  const access = cookies.get(accessTokenCookie)?.value;
  const refresh = cookies.get(refreshTokenCookie)?.value;
  const oldAccess = cookies.get(legacyAccessCookie)?.value;
  const oldRefresh = cookies.get(legacyRefreshCookie)?.value;
  const updates = new Map<string, string>();
  let accessToken = access;
  let refreshToken = refresh;

  if (oldAccess !== undefined) updates.set(legacyAccessCookie, "");
  if (oldRefresh !== undefined) updates.set(legacyRefreshCookie, "");
  if (!access && !refresh) {
    if (oldAccess && tokenMaxAge(oldAccess)) {
      accessToken = oldAccess;
      updates.set(accessTokenCookie, oldAccess);
    }
    if (oldRefresh && tokenMaxAge(oldRefresh)) {
      refreshToken = oldRefresh;
      updates.set(refreshTokenCookie, oldRefresh);
    }
  }

  if (refreshToken && tokenMaxAge(accessToken) <= 15) {
    const token = await refreshAccess(refreshToken);
    if (token === null) {
      updates.set(accessTokenCookie, "");
      updates.set(refreshTokenCookie, "");
    } else if (token) {
      updates.set(accessTokenCookie, token);
    }
  }
  if (!updates.size) return NextResponse.next();

  for (const [name, value] of updates) {
    if (value && tokenMaxAge(value)) cookies.set(name, value);
    else cookies.delete(name);
  }
  const next = NextResponse.next({ request: { headers: request.headers } });
  next.headers.set("Cache-Control", "private, no-store");
  for (const [name, value] of updates) {
    next.cookies.set(name, value, authCookieOptions(tokenMaxAge(value)));
  }
  return next;
}

async function refreshAccess(refreshToken: string) {
  const response = await fetchBackend("/auth/refresh-token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  }).catch(() => null);
  if (response?.status === 401 || response?.status === 400) return null;
  if (!response?.ok) return;

  const tokens = await response.json().catch(() => null);
  const token: unknown = tokens?.accessToken;
  if (typeof token === "string" && tokenMaxAge(token)) return token;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|brand/).*)"],
};
