"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { fetchAuth, fetchBackend } from "@/lib/auth";
import { accessTokenCookie, legacyAccessCookie, legacyRefreshCookie, refreshTokenCookie } from "@/lib/auth-cookies";

export async function logout() {
  const jar = await cookies();
  const refreshToken = jar.get(refreshTokenCookie)?.value;
  const token = jar.get(accessTokenCookie)?.value;
  if (refreshToken) {
    await fetchAuth("logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    }).catch(() => null);
  } else if (token) {
    await fetchBackend("/connection-history/end", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => null);
  }
  jar.delete(accessTokenCookie);
  jar.delete(refreshTokenCookie);
  jar.delete(legacyAccessCookie);
  jar.delete(legacyRefreshCookie);
  redirect("/login");
}
