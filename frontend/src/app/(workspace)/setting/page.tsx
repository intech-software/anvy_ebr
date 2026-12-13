import { menuKeyword, menuSearch } from "@/lib/menu-search";
import { resolveSettingsSection } from "@/lib/settings-navigation";
import { addDepartment } from "./actions";
import { DepartmentFields } from "./forms";
import { RolesPanel } from "./roles-panel";
import {
  fetchSettings, settingsRolesSchema, settingsSchema, settingsUsersSchema,
  type SettingsData, type SettingsRolesData, type SettingsUsersData,
} from "./settings-api";
import { SettingsCatalog } from "./settings-catalog";
import { UsersPanel } from "./users-panel";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string | string[]; user?: string | string[]; role?: string | string[]; q?: string | string[] }>;
}) {
  const { section, user, role, q } = await searchParams;
  const active = resolveSettingsSection(section).key;
  const [response, usersResponse, rolesResponse] = await Promise.all([
    active === "roles" ? null : fetchSettings(),
    active === "users" ? fetchSettings("/users") : null,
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
    <section className={active === "departments" ? "m-2 min-h-[calc(100%_-_1rem)] rounded-lg bg-white p-3 shadow-sm" : "m-2 h-[calc(100%_-_1rem)] min-h-0"}>
      <SettingsContent
        departments={settings.data?.departments ?? null}
        userList={userList.data}
        roleList={roleList.data}
        selectedUser={typeof user === "string" ? user : undefined}
        selectedRole={typeof role === "string" ? role : undefined}
        keyword={menuKeyword(Array.isArray(q) ? q[0] : q, menuSearch["/setting"].limit)}
        active={active}
      />
    </section>
  );
}

function SettingsContent({
  departments, userList, roleList, selectedUser, selectedRole, keyword, active,
}: {
  departments: SettingsData["departments"] | null;
  userList: SettingsUsersData | undefined;
  roleList: SettingsRolesData | undefined;
  selectedUser?: string;
  selectedRole?: string;
  keyword: string;
  active: ReturnType<typeof resolveSettingsSection>["key"];
}) {
  return (
    <>
      {active === "roles" && <RolesPanel data={roleList} keyword={keyword} selectedId={selectedRole} />}
      {active === "departments" && (
        <SettingsCatalog
          key="departments"
          title="Phòng ban"
          rows={departments}
          rowKey="name"
          columns={[{ key: "name", label: "Tên phòng ban", width: "40%" }, { key: "description", label: "Mô tả" }]}
          keyword={keyword}
          addAction={addDepartment}
        >
          <DepartmentFields />
        </SettingsCatalog>
      )}
      {active === "users" && <UsersPanel users={userList} departments={departments} keyword={keyword} selectedId={selectedUser} />}
    </>
  );
}
