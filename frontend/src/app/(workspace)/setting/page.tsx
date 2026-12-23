import { menuKeyword, menuSearch } from "@/lib/menu-search";
import { resolveSettingsSection } from "@/lib/settings-navigation";
import { DepartmentsPanel } from "./departments-panel";
import { RolesPanel } from "./roles-panel";
import {
  fetchSettings, settingsRolesSchema, settingsSchema, settingsUsersSchema,
  type SettingsData, type SettingsRolesData, type SettingsUsersData,
} from "./settings-api";
import { UsersPanel } from "./users-panel";
import { NetworkPanel } from "./network-panel";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string | string[]; user?: string | string[]; role?: string | string[]; department?: string | string[]; q?: string | string[] }>;
}) {
  const { section, user, role, department, q } = await searchParams;
  const active = resolveSettingsSection(section).key;
  if (active === "network") {
    const result = await fetchSettings("/network");
    if (!result?.ok) return <p className="p-5" role="alert">{result?.status === 403 ? "Bạn cần quyền quản lý phân quyền người dùng để cài đặt IP truy cập." : "Không thể tải danh sách IP truy cập."}</p>;
    return <NetworkPanel data={await result.json()} />;
  }
  const selectedDepartment = typeof department === "string" ? department : undefined;
  const departmentUsersPath = active === "departments" && selectedDepartment
    ? `/users?${new URLSearchParams({ department: selectedDepartment })}` as const
    : null;
  const [response, usersResponse, rolesResponse] = await Promise.all([
    active === "roles" ? null : fetchSettings(),
    active === "users" ? fetchSettings("/users") : departmentUsersPath ? fetchSettings(departmentUsersPath) : null,
    active === "roles" ? fetchSettings("/roles") : null,
  ]);
  const settings = settingsSchema.safeParse(
    response?.ok ? await response.json().catch(() => null) : null,
  );
  const userList = settingsUsersSchema.safeParse(
    usersResponse?.ok ? await usersResponse.json().catch(() => null) : null,
  );
  const roleList = settingsRolesSchema.safeParse(
    rolesResponse?.ok ? await rolesResponse.json().catch(() => null) : null,
  );

  return (
    <section className="m-2 h-[calc(100%_-_1rem)] min-h-0">
      <SettingsContent
        departments={settings.data?.departments ?? null}
        userList={userList.data}
        roleList={roleList.data}
        selectedUser={typeof user === "string" ? user : undefined}
        selectedRole={typeof role === "string" ? role : undefined}
        selectedDepartment={selectedDepartment}
        keyword={menuKeyword(Array.isArray(q) ? q[0] : q, menuSearch["/setting"].limit)}
        active={active}
      />
    </section>
  );
}

function SettingsContent({
  departments, userList, roleList, selectedUser, selectedRole, selectedDepartment, keyword, active,
}: {
  departments: SettingsData["departments"] | null;
  userList: SettingsUsersData | undefined;
  roleList: SettingsRolesData | undefined;
  selectedUser?: string;
  selectedRole?: string;
  selectedDepartment?: string;
  keyword: string;
  active: ReturnType<typeof resolveSettingsSection>["key"];
}) {
  return (
    <>
      {active === "roles" && <RolesPanel data={roleList} keyword={keyword} selectedId={selectedRole} />}
      {active === "departments" && (
        <DepartmentsPanel
          departments={departments}
          keyword={keyword}
          selectedName={selectedDepartment}
          members={userList && { users: userList.users, canReadAll: userList.canReadAll }}
        />
      )}
      {active === "users" && <UsersPanel users={userList} departments={departments} keyword={keyword} selectedId={selectedUser} />}
    </>
  );
}
