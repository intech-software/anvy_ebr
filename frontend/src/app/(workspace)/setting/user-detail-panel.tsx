"use client";

import { LoaderCircle } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { UserAvatar } from "@/components/user-avatar";
import { setUserRole } from "./actions";
import type { SettingsUsersData } from "./settings-api";

type User = SettingsUsersData["users"][number];
type Role = NonNullable<SettingsUsersData["assignableRoles"]>[number];

export function UserDetailPanel({ user, roles }: { user?: User; roles: Role[] | null }) {
  if (!user) return <p role="alert" className="text-sm text-red-700">Không thể mở thông tin người dùng này.</p>;

  const details = [
    ["Tên đăng nhập", user.username],
    ["Họ và tên", user.name],
    ["Phòng ban", user.department],
    ["Chức vụ", user.position],
    ["Email", user.email],
  ];

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <section aria-labelledby="user-detail-name" className="rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
        <div className="flex items-center gap-3 border-b border-gray-200 pb-4">
          <UserAvatar user={user} className="size-12 text-base" />
          <h2 id="user-detail-name" className="text-xl font-semibold wrap-anywhere text-slate-900 sm:text-2xl">{user.name || user.username}</h2>
        </div>
        <dl className="mt-4 grid gap-x-4 gap-y-3 text-sm sm:grid-cols-[9rem_minmax(0,1fr)]">
          {details.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-gray-600">{label}</dt>
              <dd className="mb-1 font-medium wrap-anywhere sm:mb-0">{value || "—"}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section aria-labelledby="user-roles-title" className="overflow-hidden rounded-md border border-gray-200">
        <header className="border-b border-gray-200 bg-slate-50 px-4 py-3">
          <h3 id="user-roles-title" className="font-semibold">Vai trò người dùng</h3>
          <p className="mt-1 text-sm text-gray-600">Tích hoặc bỏ tích để gán hoặc gỡ vai trò.</p>
        </header>
        {roles === null ? (
          <p role="alert" className="p-4 text-sm text-red-700">Không thể tải danh sách vai trò.</p>
        ) : roles.length === 0 ? (
          <p className="p-4 text-sm text-gray-600">Chưa có vai trò nào.</p>
        ) : (
          <div className="overflow-x-auto">
            <table aria-labelledby="user-roles-title" className="w-full min-w-[440px] text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                  <th scope="col" className="w-1/3 px-4 py-2 font-medium">Vai trò</th>
                  <th scope="col" className="px-4 py-2 font-medium">Mô tả</th>
                  <th scope="col" className="w-28 px-4 py-2 text-center font-medium">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {roles.map((role) => (
                  <RoleRow key={role.id} role={role} userId={user.id} assigned={user.roles.some(({ id }) => id === role.id)} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function RoleRow({ role, userId, assigned }: { role: Role; userId: number; assigned: boolean }) {
  const errorId = useId();
  const [selection, setSelection] = useState({ assigned, checked: assigned });
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  if (selection.assigned !== assigned) {
    setSelection({ assigned, checked: assigned });
  }

  function changeRole(next: boolean) {
    setError("");
    setSelection({ assigned, checked: next });
    startTransition(async () => {
      const result = await setUserRole(userId, role.id, next);
      if (result.status === "error") {
        setSelection(selection);
        setError(result.message);
      }
    });
  }

  return (
    <tr aria-busy={pending} className="hover:bg-gray-50">
      <th scope="row" className="px-4 py-3 font-medium wrap-anywhere">{role.name}</th>
      <td className="px-4 py-3 text-gray-600">
        <span className="wrap-anywhere">{role.description || "—"}</span>
        {error && <p role="alert" id={errorId} className="mt-1 text-red-700">{error}</p>}
      </td>
      <td className="px-4 py-3">
        <div className="relative flex items-center justify-center">
          <input
            type="checkbox"
            aria-label={`Gán vai trò ${role.name}`}
            aria-describedby={error ? errorId : undefined}
            className="size-4 cursor-pointer accent-blue-700 disabled:cursor-wait"
            checked={selection.checked}
            disabled={pending}
            onChange={({ currentTarget }) => changeRole(currentTarget.checked)}
          />
          {pending && <LoaderCircle aria-hidden="true" className="absolute right-0 size-3 animate-spin text-blue-600" />}
        </div>
      </td>
    </tr>
  );
}
