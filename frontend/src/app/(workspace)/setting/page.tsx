import { Building2, ShieldCheck, UsersRound } from "lucide-react";
import Link from "next/link";
import { addDepartment, addRole } from "./actions";
import { DepartmentFields, RoleFields } from "./forms";
import { RolePermissionsPanel } from "./role-permissions-panel";
import {
  fetchSettings, settingsRolesSchema, settingsSchema, settingsUsersSchema,
  type SettingsData, type SettingsRolesData, type SettingsUsersData,
} from "./settings-api";
import { SettingsCatalog } from "./settings-catalog";
import { UsersPanel } from "./users-panel";

const sections = [
  { key: "users", label: "Người dùng", description: "Quản lý tài khoản người dùng.", icon: UsersRound },
  { key: "departments", label: "Phòng ban", description: "Quản lý danh mục phòng ban.", icon: Building2 },
  { key: "roles", label: "Vai trò", description: "Quản lý danh mục vai trò.", icon: ShieldCheck },
] as const;

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string | string[] }>;
}) {
  const { section } = await searchParams;
  const active = sections.find(({ key }) => key === section)?.key ?? "users";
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
    <section className="m-2 flex min-h-[calc(100%_-_1rem)] flex-col gap-3 rounded-lg bg-white p-3 shadow-sm">
      <header className="border-b border-gray-200 pb-3">
        <h1 className="text-xl font-semibold">Cài đặt</h1>
        <p className="mt-1 text-sm text-gray-600">Quản lý người dùng, phòng ban và vai trò.</p>
      </header>

      <SettingsContent
        departments={settings.data?.departments ?? null}
        userList={userList.data}
        roleList={roleList.data}
        rolesForbidden={rolesResponse?.status === 403}
        active={active}
      />
    </section>
  );
}

function SettingsContent({
  departments, userList, roleList, rolesForbidden, active,
}: {
  departments: SettingsData["departments"] | null;
  userList: SettingsUsersData | undefined;
  roleList: SettingsRolesData | undefined;
  rolesForbidden: boolean;
  active: (typeof sections)[number]["key"];
}) {
  return (
    <div className="grid flex-1 gap-3 lg:grid-cols-[260px_minmax(0,1fr)]">
      <nav aria-label="Các mục cài đặt" className="space-y-1 rounded-md border border-gray-200 bg-gray-50 p-2">
        {sections.map(({ key, label, description, icon: Icon }) => (
          <Link
            key={key}
            href={`/setting?section=${key}`}
            aria-current={active === key ? "page" : undefined}
            className={`flex items-start gap-3 rounded-md p-3 ${active === key ? "bg-white shadow-sm ring-1 ring-blue-100" : "hover:bg-white"}`}
          >
            <Icon aria-hidden="true" size={20} className={`mt-0.5 shrink-0 ${active === key ? "text-blue-600" : "text-gray-500"}`} />
            <span>
              <span className="block text-sm font-semibold">{label}</span>
              <span className="mt-0.5 block text-xs leading-5 text-gray-600">{description}</span>
            </span>
          </Link>
        ))}
      </nav>
      {active === "roles" && <RolesPanel data={roleList} forbidden={rolesForbidden} />}
      {active === "departments" && (
        <SettingsCatalog
          key="departments"
          title="Phòng ban"
          rows={departments}
          rowKey="name"
          columns={[{ key: "name", label: "Tên phòng ban", width: "40%" }, { key: "description", label: "Mô tả" }]}
          searchPlaceholder="Tìm theo tên hoặc mô tả"
          addAction={addDepartment}
        >
          <DepartmentFields />
        </SettingsCatalog>
      )}
      {active === "users" && (
        <UsersPanel users={userList} departments={departments} />
      )}
    </div>
  );
}

function RolesPanel({ data, forbidden }: { data: SettingsRolesData | undefined; forbidden: boolean }) {
  if (forbidden) {
    return (
      <section className="min-w-0 rounded-lg border border-gray-200 bg-white p-4" aria-labelledby="roles-title">
        <h2 id="roles-title" className="text-xl font-semibold">Vai trò</h2>
        <p role="status" className="mt-3 text-sm text-gray-600">
          Cần quyền <code>roles.list</code> để xem danh sách vai trò.
        </p>
      </section>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <SettingsCatalog
        title="Vai trò"
        rows={data?.roles.map((role) => ({
          name: role.name,
          description: role.description,
          permissions: String(role.permissionCount),
        })) ?? null}
        rowKey="name"
        columns={[
          { key: "name", label: "Tên vai trò", width: "34%" },
          { key: "description", label: "Mô tả" },
          { key: "permissions", label: "Số quyền", width: "6rem" },
        ]}
        searchPlaceholder="Tìm theo tên hoặc mô tả vai trò"
        addAction={addRole}
        addDisabled={!data?.canCreate}
        notice={data?.canCreate === false && (
          <p className="mb-3 text-sm text-gray-600">
            Cần quyền <code>roles.create</code> để thêm vai trò.
          </p>
        )}
      >
        <RoleFields />
      </SettingsCatalog>
      {data && <RolePermissionsPanel data={data} scope="item" />}
      {data && <RolePermissionsPanel data={data} scope="user" />}
    </div>
  );
}
