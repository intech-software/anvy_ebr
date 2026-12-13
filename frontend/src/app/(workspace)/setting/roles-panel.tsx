"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { KeyRound, ShieldCheck, SquarePen, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { AlertDialog } from "radix-ui";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { settingsDirectoryHref } from "@/lib/settings-navigation";
import { addRole, deleteRole, setRoleUserPermission, updateRole, type SettingsFormState } from "./actions";
import { RoleFields } from "./forms";
import type { SettingsRolesData } from "./settings-api";
import { SettingsCatalog } from "./settings-catalog";
import { SettingsDetailHeader, SettingsDirectory, SettingsDirectoryItem } from "./settings-directory";

const overlay = "fixed inset-0 z-40 bg-black/45";
const content = "fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-md -translate-1/2 overflow-y-auto rounded-lg border border-gray-200 bg-white p-6 shadow-lg";
const cancel = "border border-gray-200 bg-white text-gray-900 hover:bg-gray-50";
const userPermissionsId = "role-user-permissions";
const userPermissionOptions = [
  { key: "users.list", label: "Xem danh sách người dùng" },
  { key: "users.create", label: "Thêm người dùng" },
  { key: "users.update", label: "Sửa người dùng" },
  { key: "users.delete", label: "Xoá người dùng" },
];

export function RolesPanel({ data, keyword, selectedId }: { data?: SettingsRolesData; keyword: string; selectedId?: string }) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<{ message: string; id?: number } | null>(null);
  const listHref = settingsDirectoryHref("roles", keyword);
  const selected = data?.roles.find(({ id }) => String(id) === selectedId);

  const list = (
      <SettingsCatalog
        title="Vai trò"
        rows={data?.roles.map((role) => ({ ...role, permissions: String(role.permissionCount) })) ?? null}
        rowKey="id"
        searchKeys={["name", "description", "permissions"]}
        keyword={keyword}
        addAction={(form) => { setFeedback(null); return addRole(form); }}
        addDisabled={!data}
        feedback={feedback?.id === undefined ? feedback?.message : undefined}
        directory={{ href: listHref, renderRow: (role) => (
          <SettingsDirectoryItem href={settingsDirectoryHref("roles", keyword, role.id)} selected={role.id === selected?.id}>
            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-700"><ShieldCheck aria-hidden="true" className="size-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{role.name}</span>
              {role.description && <span className="mt-0.5 block truncate text-xs text-gray-600">{role.description}</span>}
            </span>
            <span className="shrink-0 text-xs tabular-nums text-gray-600">{role.permissionCount} quyền</span>
          </SettingsDirectoryItem>
        ) }}
      >
        <RoleFields />
      </SettingsCatalog>
  );

  return <SettingsDirectory list={list} detail={selectedId ? (
    <>
      <SettingsDetailHeader title="Vai trò" item={selected?.name} listHref={listHref}>
        {selected && (
          <a href={`#${userPermissionsId}`} className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 text-sm font-medium text-blue-800 outline-none hover:bg-blue-100 focus-visible:ring-2 focus-visible:ring-blue-600">
            <KeyRound aria-hidden="true" className="size-4" /> Quyền
          </a>
        )}
        {selected && <RoleActions key={selected.id} role={selected} onSuccess={(message, deleted) => {
          setFeedback(deleted ? { message } : { message, id: selected.id });
          if (deleted) router.replace(listHref, { scroll: false });
        }} />}
      </SettingsDetailHeader>
      <div className="min-h-0 flex-1 overflow-auto p-3 sm:p-4">
        {feedback?.id !== undefined && feedback.id === selected?.id && <p role="status" className="mx-auto mb-3 max-w-4xl text-sm text-green-700">{feedback.message}</p>}
        {selected ? (
          <div className="mx-auto w-full max-w-4xl space-y-4">
            <section aria-labelledby="role-detail-name" className="rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
              <div className="flex items-center gap-3 border-b border-gray-200 pb-4">
                <ShieldCheck aria-hidden="true" className="size-6 shrink-0 text-blue-700" />
                <h2 id="role-detail-name" className="text-xl font-semibold wrap-anywhere sm:text-2xl">{selected.name}</h2>
              </div>
              <dl className="mt-4 grid gap-x-4 gap-y-3 text-sm sm:grid-cols-[9rem_minmax(0,1fr)]">
                <dt className="text-gray-600">Mô tả</dt>
                <dd className="whitespace-pre-wrap wrap-anywhere">{selected.description || "—"}</dd>
                <dt className="text-gray-600">Số quyền</dt>
                <dd className="font-medium tabular-nums">{selected.permissionCount}</dd>
              </dl>
            </section>
            <RoleUserPermissions key={selected.id} role={selected} />
          </div>
        ) : <p role="alert" className="text-sm text-red-700">Không thể mở thông tin vai trò này.</p>}
      </div>
    </>
  ) : undefined} />;
}

function RoleUserPermissions({ role }: { role: SettingsRolesData["roles"][number] }) {
  return (
    <section aria-labelledby={userPermissionsId} className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      <header className="border-b border-gray-200 bg-slate-50 px-4 py-3">
        <h3 id={userPermissionsId} tabIndex={-1} className="scroll-mt-4 font-semibold focus-visible:outline-2 focus-visible:outline-blue-600">Quyền quản lý người dùng</h3>
      </header>
      <div className="divide-y divide-gray-100">
        {userPermissionOptions.map(({ key, label }) => (
          <RolePermissionCheckbox key={key} roleId={role.id} permission={key} label={label} granted={role.userPermissions.includes(key)} />
        ))}
      </div>
    </section>
  );
}

function RolePermissionCheckbox({ roleId, permission, label, granted }: { roleId: number; permission: string; label: string; granted: boolean }) {
  const [selection, setSelection] = useState({ granted, checked: granted });
  const [result, setResult] = useState<SettingsFormState | null>(null);
  const [pending, startTransition] = useTransition();
  if (selection.granted !== granted) setSelection({ granted, checked: granted });

  function change(next: boolean) {
    setResult(null);
    setSelection({ granted, checked: next });
    startTransition(async () => {
      const response = await setRoleUserPermission(roleId, permission, next);
      if (response.status === "error") setSelection(selection);
      setResult(response);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 px-4 hover:bg-blue-50">
      <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3 py-2 text-sm">
        <input type="checkbox" name="permission" value={permission} checked={selection.checked} disabled={pending} onChange={({ currentTarget }) => change(currentTarget.checked)} className="size-4 shrink-0 accent-blue-700" />
        <span>{label}</span>
      </label>
      {pending ? (
        <span role="status" className="text-xs text-gray-600">Đang lưu…</span>
      ) : result && (
        <span role={result.status === "error" ? "alert" : "status"} className={`text-xs ${result.status === "error" ? "text-red-700" : "text-green-700"}`}>
          {result.status === "error" ? result.message : "Đã lưu"}
        </span>
      )}
    </div>
  );
}

function RoleActions({ role, onSuccess }: {
  role: SettingsRolesData["roles"][number];
  onSuccess: (message: string, deleted: boolean) => void;
}) {
  const [active, setActive] = useState<"edit" | "delete" | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function changeDialog(action: typeof active, open: boolean) {
    if (pending) return;
    setError("");
    setActive(open ? action : null);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    startTransition(async () => {
      const result = active === "edit" ? await updateRole(role.id, form) : await deleteRole(role.id);
      if (result.status === "error") {
        setError(result.message);
        return;
      }
      onSuccess(result.message, active === "delete");
      setActive(null);
    });
  }

  return (
    <>
      <Dialog.Root open={active === "edit"} onOpenChange={(open) => changeDialog("edit", open)}>
        <Dialog.Trigger asChild>
          <Button type="button" aria-label={`Sửa vai trò ${role.name}`} title="Sửa vai trò">
            <SquarePen aria-hidden="true" />
            Sửa
          </Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className={overlay} />
          <Dialog.Content className={content}>
            <Dialog.Title className="text-lg font-semibold">Sửa vai trò</Dialog.Title>
            <Dialog.Description className="sr-only">Cập nhật tên và mô tả của vai trò {role.name}.</Dialog.Description>
            <form onSubmit={submit} className="mt-4 space-y-4">
              <fieldset disabled={pending}><RoleFields role={role} /></fieldset>
              {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
              <div className="flex justify-end gap-2">
                <Dialog.Close asChild><Button type="button" className={cancel} disabled={pending}>Hủy</Button></Dialog.Close>
                <Button type="submit" disabled={pending}>{pending ? "Đang lưu…" : "Lưu"}</Button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <AlertDialog.Root open={active === "delete"} onOpenChange={(open) => changeDialog("delete", open)}>
        <AlertDialog.Trigger asChild>
          <Button type="button" aria-label={`Xoá vai trò ${role.name}`} title="Xoá vai trò" className="bg-red-700 hover:bg-red-800">
            <Trash2 aria-hidden="true" />
            Xoá
          </Button>
        </AlertDialog.Trigger>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className={overlay} />
          <AlertDialog.Content className={content}>
            <AlertDialog.Title className="text-lg font-semibold">Xoá vai trò</AlertDialog.Title>
            <AlertDialog.Description className="mt-2 text-sm wrap-anywhere text-gray-600">
              Xoá vai trò <strong>{role.name}</strong> sẽ gỡ vai trò khỏi các tài khoản đang được gán và xoá cấu hình quyền của vai trò này.
            </AlertDialog.Description>
            <form onSubmit={submit} className="mt-4 space-y-3">
              {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
              <div className="flex justify-end gap-2">
                <AlertDialog.Cancel asChild><Button type="button" className={cancel} disabled={pending}>Hủy</Button></AlertDialog.Cancel>
                <Button type="submit" className="bg-red-700 hover:bg-red-800" disabled={pending}>{pending ? "Đang xoá…" : "Xoá"}</Button>
              </div>
            </form>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  );
}
