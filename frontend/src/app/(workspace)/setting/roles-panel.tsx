"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ShieldCheck, SquarePen, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { AlertDialog } from "radix-ui";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { settingsDirectoryHref } from "@/lib/settings-navigation";
import { addRole, deleteRole, setRoleUserPermission, updateRole } from "./actions";
import { RoleFields } from "./forms";
import type { SettingsRolesData } from "./settings-api";
import { SettingsCatalog } from "./settings-catalog";
import { SettingsDetailHeader, SettingsDirectory, SettingsDirectoryItem } from "./settings-directory";

const overlay = "fixed inset-0 z-40 bg-black/45";
const content = "fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-md -translate-1/2 overflow-y-auto rounded-lg border border-gray-200 bg-white p-6 shadow-lg";
const cancel = "border border-gray-200 bg-white text-gray-900 hover:bg-gray-50";
const rolePermissionsId = "role-permissions";

export function RolesPanel({ data, keyword, selectedId }: { data?: SettingsRolesData; keyword: string; selectedId?: string }) {
  const router = useRouter();
  const listHref = settingsDirectoryHref("roles", keyword);
  const selected = data?.roles.find(({ id }) => String(id) === selectedId);

  const list = (
      <SettingsCatalog
        title="Vai trò"
        rows={data?.roles.map((role) => ({ ...role, permissions: String(role.permissionCount) })) ?? null}
        rowKey="id"
        searchKeys={["name", "description", "permissions"]}
        keyword={keyword}
        addAction={addRole}
        addDisabled={!data}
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
        {selected && <RoleActions key={selected.id} role={selected} onDelete={() => router.replace(listHref, { scroll: false })} />}
      </SettingsDetailHeader>
      <div className="min-h-0 flex-1 overflow-auto p-3 sm:p-4">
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
            <RolePermissions key={selected.id} role={selected} permissions={data?.permissions ?? []} />
          </div>
        ) : <p role="alert" className="text-sm text-red-700">Không thể mở thông tin vai trò này.</p>}
      </div>
    </>
  ) : undefined} />;
}

function RolePermissions({ role, permissions }: {
  role: SettingsRolesData["roles"][number];
  permissions: SettingsRolesData["permissions"];
}) {
  const granted = new Set(role.permissionNames);
  return (
    <section aria-labelledby={rolePermissionsId} className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      <header className="border-b border-gray-200 bg-slate-50 px-4 py-3">
        <h3 id={rolePermissionsId} className="font-semibold">Quyền của vai trò</h3>
      </header>
      <div className="divide-y divide-gray-100">
        {permissions.length ? permissions.map(({ name, description, editable }) => (
          <RolePermissionCheckbox key={name} roleId={role.id} permission={name} label={description?.trim() || name} granted={granted.has(name)} editable={editable} />
        )) : <p className="px-4 py-3 text-sm text-gray-600">Chưa có quyền trong danh mục.</p>}
      </div>
    </section>
  );
}

function RolePermissionCheckbox({ roleId, permission, label, granted, editable }: {
  roleId: number; permission: string; label: string; granted: boolean; editable: boolean;
}) {
  const [selection, setSelection] = useState({ granted, checked: granted });
  const [pending, startTransition] = useTransition();
  if (selection.granted !== granted) setSelection({ granted, checked: granted });

  function change(next: boolean) {
    setSelection({ granted, checked: next });
    startTransition(async () => {
      const response = await setRoleUserPermission(roleId, permission, next);
      if (response.status === "error") {
        setSelection(selection);
        toast.error(response.message);
      } else {
        toast.success(next ? `Đã cấp quyền ${label.toLocaleLowerCase("vi")}.` : `Đã gỡ quyền ${label.toLocaleLowerCase("vi")}.`);
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 px-4 hover:bg-blue-50">
      <label className={`flex min-h-11 flex-1 items-center gap-3 py-2 text-sm${editable ? " cursor-pointer" : ""}`}>
        <input type="checkbox" name="permission" value={permission} checked={selection.checked} disabled={pending || !editable} onChange={({ currentTarget }) => change(currentTarget.checked)} className="size-4 shrink-0 accent-blue-700" />
        <span>{label}</span>
        {!editable && <span className="text-xs text-gray-600">Chỉ xem</span>}
      </label>
      {pending && <span role="status" className="text-xs text-gray-600">Đang lưu…</span>}
    </div>
  );
}

function RoleActions({ role, onDelete }: {
  role: SettingsRolesData["roles"][number];
  onDelete: () => void;
}) {
  const [active, setActive] = useState<"edit" | "delete" | null>(null);
  const [pending, startTransition] = useTransition();

  function changeDialog(action: typeof active, open: boolean) {
    if (pending) return;
    setActive(open ? action : null);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = active === "edit" ? await updateRole(role.id, form) : await deleteRole(role.id);
      if (result.status === "error") {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      if (active === "delete") onDelete();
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
