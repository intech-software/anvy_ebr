import { cookies, headers } from "next/headers";
import { cache } from "react";
import { z } from "zod";
import { fetchBackend as requestBackend } from "./backend-api";
import { accessTokenCookie } from "./auth-cookies";

export { accessTokenCookie };

export async function fetchBackend(path: string, init?: RequestInit) {
  const outgoing = new Headers(init?.headers);
  if (/^\/(items|production-orders|audit-logs|settings\/network|connection-history\/presence)(?:[/?]|$)/.test(path)) {
    const header = process.env.EBR_PEER_HEADER;
    const chain = header && (await headers()).get(header);
    outgoing.set("X-Forwarded-For", chain || "unknown");
  }
  return requestBackend(path, { ...init, headers: outgoing });
}

const sessionUserSchema = z.object({
  username: z.string(),
  name: z.string().nullable(),
  email: z.string().nullable().default(null),
  position: z.string().nullable(),
  department: z.string(),
  avatar: z.string().nullable(),
});

export type SessionUser = z.infer<typeof sessionUserSchema>;

export function fetchAuth(path: "login" | "logout" | "me" | "password" | "avatar", init?: RequestInit) {
  return fetchBackend(`/auth/${path}`, init);
}

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(accessTokenCookie)?.value;
  if (!token) return null;

  try {
    const response = await fetchAuth("me", {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.ok ? sessionUserSchema.parse(await response.json()) : null;
  } catch {
    return null;
  }
});
