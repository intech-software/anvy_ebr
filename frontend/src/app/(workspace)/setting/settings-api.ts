import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fetchBackend, sessionCookie } from "@/lib/auth";

export const settingsSchema = z.object({
  departments: z.array(z.object({ name: z.string(), description: z.string().nullable() })),
});

export type SettingsData = z.infer<typeof settingsSchema>;

export const settingsUsersSchema = z.object({
  users: z.array(z.object({
    username: z.string(),
    name: z.string().nullable(),
    email: z.string().nullable(),
    department: z.string(),
    position: z.string().nullable(),
  })),
  canReadAll: z.boolean(),
});

export type SettingsUsersData = z.infer<typeof settingsUsersSchema>;

export const settingsRolesSchema = z.object({
  roles: z.array(z.object({
    id: z.number().int().positive(),
    name: z.string(),
    description: z.string().nullable(),
    permissionCount: z.number().int().nonnegative(),
  })),
  canCreate: z.boolean(),
});

export type SettingsRolesData = z.infer<typeof settingsRolesSchema>;

export async function fetchSettings(path: "" | "/users" | "/departments" | "/roles" = "", body?: Record<string, unknown>) {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) redirect("/login");

  const headers: HeadersInit = { Authorization: `Bearer ${token}` };
  if (body) headers["Content-Type"] = "application/json";
  const response = await fetchBackend(`/settings${path}`, {
    method: body ? "POST" : "GET",
    headers,
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => null);

  if (response?.status === 401) redirect("/login");
  return response;
}
