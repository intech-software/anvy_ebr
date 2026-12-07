"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { fetchAuth, fetchBackend, sessionCookie } from "@/lib/auth";
import { refreshCookie } from "@/lib/session-cookies";

export async function logout() {
  const jar = await cookies();
  const refreshToken = jar.get(refreshCookie)?.value;
  const token = jar.get(sessionCookie)?.value;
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
  jar.delete(sessionCookie);
  jar.delete(refreshCookie);
  redirect("/login");
}
