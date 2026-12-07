export const accessTokenCookie = "access_token";
export const refreshTokenCookie = "refresh_token";
export const legacyAccessCookie = "anvy_ebr_session";
export const legacyRefreshCookie = "anvy_ebr_refresh";

export function tokenMaxAge(token: string | undefined) {
  if (!token) return 0;
  try {
    const [, payload, signature] = token.split(".");
    if (!payload || !signature) return 0;
    const { exp } = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { exp?: number };
    return typeof exp === "number" && Number.isSafeInteger(exp)
      ? Math.max(0, exp - Math.floor(Date.now() / 1000))
      : 0;
  } catch {
    return 0;
  }
}

export function authCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.AUTH_COOKIE_SECURE === undefined
      ? process.env.NODE_ENV === "production"
      : process.env.AUTH_COOKIE_SECURE === "true",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
