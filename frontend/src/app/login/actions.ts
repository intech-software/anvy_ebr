"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fetchAuth } from "@/lib/auth";
import { accessTokenCookie, authCookieOptions, legacyAccessCookie, legacyRefreshCookie, refreshTokenCookie, tokenMaxAge } from "@/lib/auth-cookies";

const tokenSchema = z.object({ accessToken: z.string().min(1), refreshToken: z.string().min(1) });
const unavailable = "Không thể kết nối đến hệ thống. Vui lòng thử lại.";

export async function login(_previousError: string, formData: FormData) {
  let tokens: z.infer<typeof tokenSchema>;
  try {
    const response = await fetchAuth("login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: formData.get("username"),
        password: formData.get("password"),
      }),
    });

    if (response.status === 400) {
      return "Tên đăng nhập hoặc mật khẩu không đúng định dạng.";
    }
    if (response.status === 401) {
      return "Tên đăng nhập hoặc mật khẩu không đúng.";
    }
    if (!response.ok) return unavailable;

    tokens = tokenSchema.parse(await response.json());
  } catch {
    return unavailable;
  }

  const jar = await cookies();
  jar.delete(legacyAccessCookie);
  jar.delete(legacyRefreshCookie);
  jar.set(accessTokenCookie, tokens.accessToken, authCookieOptions(tokenMaxAge(tokens.accessToken)));
  jar.set(refreshTokenCookie, tokens.refreshToken, authCookieOptions(tokenMaxAge(tokens.refreshToken)));
  redirect("/");
}
