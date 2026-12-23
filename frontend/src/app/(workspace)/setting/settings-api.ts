import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fetchBackend, accessTokenCookie } from "@/lib/auth";

export const settingsSchema = z.object({
  departments: z.array(z.object({ name: z.string(), description: z.string().nullable() })),
});

export type SettingsData = z.infer<typeof settingsSchema>;

const userRoleSchema = z.object({ id: z.number().int().positive(), name: z.string() });

export const settingsUsersSchema = z.object({
  users: z.array(z.object({
    id: z.number().int().positive(),
    username: z.string(),
    name: z.string().nullable(),
    email: z.string().nullable(),
    department: z.string(),
    position: z.string().nullable(),
    avatar: z.string().nullable().default(null),
    roles: z.array(userRoleSchema).default([]),
    canUpdate: z.boolean(),
    canDelete: z.boolean(),
  })),
  canReadAll: z.boolean(),
  canCreate: z.boolean().default(false),
  assignableRoles: z.array(userRoleSchema.extend({
    description: z.string().nullable().default(null),
  })).nullable().default(null),
});

export type SettingsUsersData = z.infer<typeof settingsUsersSchema>;

export const settingsRolesSchema = z.object({
  permissions: z.array(z.object({
    name: z.string(),
    description: z.string().nullable(),
    editable: z.boolean(),
  })),
  roles: z.array(z.object({
    id: z.number().int().positive(),
    name: z.string(),
    description: z.string().nullable(),
    permissionCount: z.number().int().nonnegative(),
    permissionNames: z.array(z.string()),
  })),
});

export type SettingsRolesData = z.infer<typeof settingsRolesSchema>;

type SettingsPath =
  | "/network"
  | "" | "/users" | "/departments" | "/roles"
  | `/users?${string}`
  | `/users/${number}`
  | `/roles/${number}`
  | `/roles/${number}/${"user-assignment" | "user-permissions"}`;

export async function fetchSettings(
  path: SettingsPath = "",
  body?: Record<string, unknown>,
  method?: "POST" | "PUT" | "PATCH" | "DELETE",
) {
  const token = (await cookies()).get(accessTokenCookie)?.value;
  if (!token) redirect("/login");

  const headers: HeadersInit = { Authorization: `Bearer ${token}` };
  if (body) headers["Content-Type"] = "application/json";
  const response = await fetchBackend(`/settings${path}`, {
    method: method ?? (body ? "POST" : "GET"),
    headers,
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => null);

  if (response?.status === 401) redirect("/login");
  return response;
}
