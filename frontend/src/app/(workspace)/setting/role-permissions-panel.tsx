"use client";

import { useActionState, useState } from "react";
import { saveUserRoleAssignment, saveUserRolePermissions, type SettingsFormState } from "./actions";
import { userPermissionOptions } from "./role-permission-options";
import type { SettingsRolesData } from "./settings-api";

type Role = SettingsRolesData["roles"][number];

const field = "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm";
const button = "rounded-md px-3 py-2 text-sm font-medium disabled:opacity-50";
const primaryButton = `${button} bg-slate-900 text-white hover:bg-slate-700`;
const outlineButton = `${button} border border-gray-300 hover:bg-gray-50`;

export function RolePermissionsPanel({ data }: { data: SettingsRolesData }) {
  const [selected, setSelected] = useState("");
  const role = data.roles.find(({ id }) => String(id) === selected);
  if (!data.canManageUserPermissions) return null;

  return (
    <section aria-labelledby="user-role-title" className="rounded-lg border border-gray-200 p-4">
      <h3 id="user-role-title" className="mb-3 font-semibold">Phân quyền người dùng</h3>
      <label htmlFor="user-role" className="mb-1 block text-sm font-medium">Chọn vai trò</label>
      <select id="user-role" value={selected} onChange={(event) => setSelected(event.target.value)} className={`${field} max-w-sm`}>
        <option value="">Chọn vai trò</option>
        {data.roles.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select>
      {role && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <PermissionForm key={`permissions-${role.id}`} role={role} />
          {role.isUserRole ? (
            <AssignmentForm key={`assignment-${role.id}`} roleId={role.id} />
          ) : (
            <p className="rounded-md bg-gray-50 p-3 text-sm text-gray-600">
              Mục gán tài khoản áp dụng cho vai trò dành riêng cho quản lý người dùng.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function PermissionForm({ role }: { role: Role }) {
  const [result, submit, pending] = useActionState(saveUserRolePermissions.bind(null, role.id), null);
  const [permissions, setPermissions] = useState<string[]>(role.userPermissions);

  return (
    <form action={submit} className="space-y-3 rounded-md border border-gray-200 p-3">
      <fieldset disabled={pending} className="space-y-2">
        <legend className="mb-1 text-sm font-semibold">Quyền thao tác</legend>
        {userPermissionOptions.map(({ value, label }) => (
          <label key={value} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="permission"
              value={value}
              checked={permissions.includes(value)}
              onChange={({ currentTarget }) => {
                setPermissions(currentTarget.checked
                  ? [...permissions, value]
                  : permissions.filter((permission) => permission !== value));
              }}
              className="size-4 accent-blue-700"
            />
            {label}
          </label>
        ))}
      </fieldset>
      <ResultMessage result={result} />
      <button type="submit" disabled={pending} className={primaryButton}>{pending ? "Đang lưu…" : "Lưu quyền"}</button>
    </form>
  );
}

function AssignmentForm({ roleId }: { roleId: number }) {
  const [result, submit, pending] = useActionState(saveUserRoleAssignment.bind(null, roleId), null);
  const [username, setUsername] = useState("");

  return (
    <form action={submit} className="space-y-3 rounded-md border border-gray-200 p-3">
      <div>
        <label htmlFor="user-assignment-username" className="mb-1 block text-sm font-semibold">Tên đăng nhập</label>
        <input
          id="user-assignment-username"
          name="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required minLength={2} maxLength={50} autoComplete="off"
          className={field}
        />
      </div>
      <ResultMessage result={result} />
      <div className="flex flex-wrap gap-2">
        <button type="submit" name="assignment" value="assign" disabled={pending} className={primaryButton}>Gán vai trò</button>
        <button type="submit" name="assignment" value="remove" disabled={pending} className={outlineButton}>Gỡ vai trò</button>
      </div>
    </form>
  );
}

function ResultMessage({ result }: { result: SettingsFormState | null }) {
  if (!result) return null;
  return (
    <p role={result.status === "error" ? "alert" : "status"} className={result.status === "error" ? "text-sm text-red-700" : "text-sm text-green-700"}>
      {result.message}
    </p>
  );
}
