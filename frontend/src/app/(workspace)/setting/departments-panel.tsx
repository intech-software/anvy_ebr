"use client";

import { Building2 } from "lucide-react";
import Link from "next/link";
import { UserAvatar } from "@/components/user-avatar";
import { settingsDirectoryHref } from "@/lib/settings-navigation";
import { addDepartment } from "./actions";
import { DepartmentFields } from "./forms";
import type { SettingsData, SettingsUsersData } from "./settings-api";
import { SettingsCatalog } from "./settings-catalog";
import { SettingsDetailHeader, SettingsDirectory, SettingsDirectoryItem } from "./settings-directory";

type DepartmentMembers = Pick<SettingsUsersData, "canReadAll" | "users">;

export function DepartmentsPanel({ departments, keyword, selectedName, members }: {
  departments: SettingsData["departments"] | null;
  keyword: string;
  selectedName?: string;
  members?: DepartmentMembers;
}) {
  const listHref = settingsDirectoryHref("departments", keyword);
  const selected = departments?.find(({ name }) => name === selectedName);

  const list = (
    <SettingsCatalog
      title="Phòng ban"
      rows={departments}
      rowKey="name"
      searchKeys={["name", "description"]}
      keyword={keyword}
      addAction={addDepartment}
      directory={{ href: listHref, renderRow: (department) => (
        <SettingsDirectoryItem href={settingsDirectoryHref("departments", keyword, department.name)} selected={department.name === selected?.name}>
          <span className="grid size-9 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-700">
            <Building2 aria-hidden="true" className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{department.name}</span>
            {department.description && <span className="mt-0.5 block truncate text-xs text-gray-600">{department.description}</span>}
          </span>
        </SettingsDirectoryItem>
      ) }}
    >
      <DepartmentFields />
    </SettingsCatalog>
  );

  return <SettingsDirectory list={list} detail={selectedName ? (
    <>
      <SettingsDetailHeader title="Phòng ban" item={selected?.name} listHref={listHref} />
      <div className="min-h-0 flex-1 overflow-auto p-3 sm:p-4">
        {selected ? (
          <div className="mx-auto w-full max-w-4xl space-y-4">
            <section aria-labelledby="department-detail-name" className="rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
              <div className="flex items-center gap-3 border-b border-gray-200 pb-4">
                <Building2 aria-hidden="true" className="size-6 shrink-0 text-blue-700" />
                <h2 id="department-detail-name" className="text-xl font-semibold wrap-anywhere sm:text-2xl">{selected.name}</h2>
              </div>
              <dl className="mt-4 grid gap-x-4 gap-y-3 text-sm sm:grid-cols-[9rem_minmax(0,1fr)]">
                <dt className="text-gray-600">Mô tả</dt>
                <dd className="whitespace-pre-wrap wrap-anywhere">{selected.description || "—"}</dd>
              </dl>
            </section>
            <DepartmentMembersTable members={members} />
          </div>
        ) : <p role="alert" className="text-sm text-red-700">Không thể mở thông tin phòng ban này.</p>}
      </div>
    </>
  ) : undefined} />;
}

function DepartmentMembersTable({ members }: { members?: DepartmentMembers }) {
  return (
    <section aria-labelledby="department-members-title" className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      <header className="flex items-center gap-2 border-b border-gray-200 bg-slate-50 px-4 py-3">
        <h3 id="department-members-title" className="font-semibold">Thành viên phòng ban</h3>
        {members?.canReadAll && <span className="rounded-full bg-white px-2 py-0.5 text-sm tabular-nums text-gray-600">{members.users.length}</span>}
      </header>
      {!members && <p role="alert" className="p-4 text-sm text-red-700">Không thể tải danh sách thành viên.</p>}
      {members && !members.canReadAll && <p className="p-4 text-sm text-gray-600">Cần quyền Xem danh sách người dùng để xem toàn bộ thành viên.</p>}
      {members?.canReadAll && !members.users.length && <p className="p-4 text-sm text-gray-600">Phòng ban chưa có thành viên.</p>}
      {!!members?.users.length && (
        <div className="overflow-x-auto">
          <table aria-labelledby="department-members-title" className="w-full min-w-[440px] text-left text-sm">
            <thead className="border-b border-gray-200">
              <tr>
                <th scope="col" className="w-2/5 px-4 py-2 font-medium">Người dùng</th>
                <th scope="col" className="px-4 py-2 font-medium">Chức vụ</th>
                <th scope="col" className="px-4 py-2 font-medium">Email</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {members.users.map((member) => (
                <tr key={member.id} className="hover:bg-gray-50">
                  <th scope="row" className="px-4 py-3 font-normal">
                    <Link href={settingsDirectoryHref("users", "", member.id)} className="inline-flex items-center gap-3 rounded-sm text-blue-700 hover:underline focus-visible:outline-2">
                      <UserAvatar user={member} className="size-8 text-xs" />
                      <span className="min-w-0 wrap-anywhere">
                        <span className="block font-medium">{member.name || member.username}</span>
                        {member.name && <span className="block text-xs text-gray-600">{member.username}</span>}
                      </span>
                    </Link>
                  </th>
                  <td className="px-4 py-3 wrap-anywhere text-gray-600">{member.position || "—"}</td>
                  <td className="px-4 py-3 wrap-anywhere text-gray-600">{member.email || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
