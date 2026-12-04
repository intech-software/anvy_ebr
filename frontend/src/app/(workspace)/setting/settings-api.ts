import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fetchBackend, sessionCookie } from "@/lib/auth";
import { itemPermissionOptions, userPermissionOptions } from "./role-permission-options";

export const settingsSchema = z.object({
  departments: z.array(z.object({ name: z.string(), description: z.string().nullable() })),
});

export type SettingsData = z.infer<typeof settingsSchema>;

export const settingsUsersSchema = z.object({
  users: z.array(z.object({
    id: z.number().int().positive(),
    username: z.string(),
    name: z.string().nullable(),
    email: z.string().nullable(),
    department: z.string(),
    position: z.string().nullable(),
    canUpdate: z.boolean(),
    canDelete: z.boolean(),
  })),
  canReadAll: z.boolean(),
  canCreate: z.boolean(),
});

export type SettingsUsersData = z.infer<typeof settingsUsersSchema>;

export const settingsRolesSchema = z.object({
  roles: z.array(z.object({
    id: z.number().int().positive(),
    name: z.string(),
    description: z.string().nullable(),
    permissionCount: z.number().int().nonnegative(),
    itemPermissions: z.array(z.enum(itemPermissionOptions.map(({ value }) => value))).default([]),
    isItemRole: z.boolean().default(false),
    userPermissions: z.array(z.enum(userPermissionOptions.map(({ value }) => value))).default([]),
    isUserRole: z.boolean().default(false),
  })),
  canCreate: z.boolean(),
  canEditItemPermissions: z.boolean().default(false),
  canAssignItemRoles: z.boolean().default(false),
  canManageUserPermissions: z.boolean().default(false),
});

export type SettingsRolesData = z.infer<typeof settingsRolesSchema>;

type SettingsPath =
  | "" | "/users" | "/departments" | "/roles"
  | `/users/${number}`
  | `/roles/${number}/${"item" | "user"}-${"permissions" | "assignment"}`;

export async function fetchSettings(
  path: SettingsPath = "",
  body?: Record<string, unknown>,
  method?: "POST" | "PUT" | "DELETE",
) {
  const token = (await cookies()).get(sessionCookie)?.value;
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
