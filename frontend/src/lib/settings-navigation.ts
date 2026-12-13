import { Building2, ShieldCheck, UsersRound } from "lucide-react";

export const settingsSections = [
  { key: "users", name: "Người dùng", icon: UsersRound, href: "/setting?section=users" },
  { key: "departments", name: "Phòng ban", icon: Building2, href: "/setting?section=departments" },
  { key: "roles", name: "Vai trò", icon: ShieldCheck, href: "/setting?section=roles" },
] as const;

export function resolveSettingsSection(section: string | string[] | null | undefined) {
  return settingsSections.find(({ key }) => key === section) ?? settingsSections[0];
}

export function settingsDirectoryHref(section: "users" | "roles", keyword: string, id?: number) {
  const params = new URLSearchParams({ section });
  if (id !== undefined) params.set(section === "users" ? "user" : "role", String(id));
  if (keyword) params.set("q", keyword);
  return `/setting?${params}`;
}
