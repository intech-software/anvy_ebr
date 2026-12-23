import { Building2, Network, ShieldCheck, UsersRound } from "lucide-react";

export const settingsSections = [
  { key: "users", name: "Người dùng", icon: UsersRound, href: "/setting?section=users" },
  { key: "departments", name: "Phòng ban", icon: Building2, href: "/setting?section=departments" },
  { key: "roles", name: "Vai trò", icon: ShieldCheck, href: "/setting?section=roles" },
  { key: "network", name: "IP truy cập", icon: Network, href: "/setting?section=network" },
] as const;

export function resolveSettingsSection(section: string | string[] | null | undefined) {
  return settingsSections.find(({ key }) => key === section) ?? settingsSections[0];
}

const settingsDetailParams = { users: "user", roles: "role", departments: "department" } as const;

export function settingsDirectoryHref(section: keyof typeof settingsDetailParams, keyword: string, id?: number | string) {
  const params = new URLSearchParams({ section });
  if (id !== undefined) params.set(settingsDetailParams[section], String(id));
  if (keyword) params.set("q", keyword);
  return `/setting?${params}`;
}

export function clearSettingsDetail(params: URLSearchParams) {
  for (const name of Object.values(settingsDetailParams)) params.delete(name);
}

export function hasSettingsDetail(params: Pick<URLSearchParams, "has">) {
  return Object.values(settingsDetailParams).some((name) => params.has(name));
}
