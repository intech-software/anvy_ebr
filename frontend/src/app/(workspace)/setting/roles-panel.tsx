"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ShieldCheck, SquarePen, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { AlertDialog } from "radix-ui";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { settingsDirectoryHref } from "@/lib/settings-navigation";
import { addRole, deleteRole, updateRole } from "./actions";
import { RoleFields } from "./forms";
import type { SettingsRolesData } from "./settings-api";
import { SettingsCatalog } from "./settings-catalog";
import { SettingsDetailHeader, SettingsDirectory, SettingsDirectoryItem } from "./settings-directory";

const overlay = "fixed inset-0 z-40 bg-black/45";
const content = "fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-md -translate-1/2 overflow-y-auto rounded-lg border border-gray-200 bg-white p-6 shadow-lg";
const cancel = "border border-gray-200 bg-white text-gray-900 hover:bg-gray-50";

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
        columns={[
          { key: "name", label: "Tên vai trò", width: "34%" },
          { key: "description", label: "Mô tả" },
          { key: "permissions", label: "Số quyền", width: "6rem" },
        ]}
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
        {selected && <RoleActions key={selected.id} role={selected} onSuccess={(message, deleted) => {
          setFeedback(deleted ? { message } : { message, id: selected.id });
          if (deleted) router.replace(listHref, { scroll: false });
        }} />}
      </SettingsDetailHeader>
      <div className="min-h-0 flex-1 overflow-auto p-3 sm:p-4">
        {feedback?.id !== undefined && feedback.id === selected?.id && <p role="status" className="mx-auto mb-3 max-w-4xl text-sm text-green-700">{feedback.message}</p>}
        {selected ? (
          <section aria-labelledby="role-detail-name" className="mx-auto w-full max-w-4xl rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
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
        ) : <p role="alert" className="text-sm text-red-700">Không thể mở thông tin vai trò này.</p>}
      </div>
    </>
  ) : undefined} />;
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
