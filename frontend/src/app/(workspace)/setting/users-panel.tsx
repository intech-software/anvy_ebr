"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { SquarePen, Trash2, X } from "lucide-react";
import { AlertDialog } from "radix-ui";
import { useState, useTransition, type FormEvent } from "react";
import { addUser, deleteUser, updateUser } from "./actions";
import { UserFields } from "./forms";
import { SettingsCatalog } from "./settings-catalog";
import type { SettingsData, SettingsUsersData } from "./settings-api";

type User = SettingsUsersData["users"][number];
type Departments = SettingsData["departments"];

const iconButton = "grid size-8 shrink-0 place-items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-2";
const button = "rounded-md px-3 py-2 text-sm font-medium disabled:opacity-50";
const cancelButton = `${button} border border-gray-200 hover:bg-gray-50`;
const dialogContent = "fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] -translate-1/2 overflow-y-auto rounded-lg border border-gray-200 bg-white p-6 shadow-lg";

export function UsersPanel({ users, departments }: { users?: SettingsUsersData; departments: Departments | null }) {
  const canManage = users?.users.some(({ canUpdate, canDelete }) => canUpdate || canDelete);

  return (
    <SettingsCatalog
      title="Người dùng"
      rows={users?.users ?? null}
      rowKey="id"
      columns={[
        { key: "username", label: "Tên đăng nhập" },
        { key: "name", label: "Họ và tên" },
        { key: "email", label: "Email", width: "25%" },
        { key: "department", label: "Phòng ban" },
        { key: "position", label: "Chức vụ" },
      ]}
      searchPlaceholder="Tìm theo tên, email hoặc phòng ban"
      addAction={addUser}
      addDisabled={!users?.canCreate || !departments?.length}
      rowActions={canManage ? (user, onSuccess) => (
        <div className="flex justify-end gap-1">
          {user.canUpdate && departments && <EditUser user={user} departments={departments} onSuccess={onSuccess} />}
          {user.canDelete && <DeleteUser user={user} onSuccess={onSuccess} />}
        </div>
      ) : undefined}
      notice={
        <>
          {departments === null ? (
            <p role="alert" className="mb-3 text-sm text-red-700">
              Không thể tải danh sách phòng ban để cập nhật tài khoản.
            </p>
          ) : users?.canCreate && !departments.length && (
            <p className="mb-3 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
              Thêm phòng ban trước khi tạo tài khoản.
            </p>
          )}
          {users?.canCreate === false && (
            <p className="mb-3 text-sm text-gray-600">
              Cần quyền <code>users.create</code> để thêm người dùng.
            </p>
          )}
          {users?.canReadAll === false && (
            <p className="mb-3 text-sm text-gray-600">
              Bạn đang xem tài khoản của mình. Cần quyền <code>users.list</code> để xem toàn bộ danh sách.
            </p>
          )}
        </>
      }
    >
      <UserFields departments={departments ?? []} />
    </SettingsCatalog>
  );
}

function EditUser({ user, departments, onSuccess }: { user: User; departments: Departments; onSuccess: (message: string) => void }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError("");
    startTransition(async () => {
      const result = await updateUser(user.id, data);
      if (result.status === "success") {
        onSuccess(result.message);
        setOpen(false);
      } else {
        setError(result.message);
      }
    });
  }

  return (
    <Dialog.Root open={open} onOpenChange={(next) => {
      if (pending) return;
      if (next) setError("");
      setOpen(next);
    }}>
      <Dialog.Trigger asChild>
        <button type="button" aria-label={`Sửa ${user.username}`} title="Sửa người dùng" className={`${iconButton} text-slate-700 hover:bg-gray-100 focus-visible:outline-blue-600`}>
          <SquarePen aria-hidden="true" size={16} />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <Dialog.Content className={`${dialogContent} max-w-xl`}>
          <Dialog.Title className="mb-4 pr-8 text-lg font-semibold">Sửa người dùng</Dialog.Title>
          <Dialog.Description className="sr-only">Cập nhật thông tin tài khoản {user.username}.</Dialog.Description>
          <form onSubmit={submit} className="space-y-4">
            <fieldset disabled={pending}>
              <UserFields departments={departments} user={user} />
            </fieldset>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <div className="flex justify-end gap-2">
              <Dialog.Close asChild><button type="button" disabled={pending} className={cancelButton}>Hủy</button></Dialog.Close>
              <button type="submit" disabled={pending} className={`${button} bg-slate-900 text-white hover:bg-slate-700`}>
                {pending ? "Đang lưu…" : "Lưu"}
              </button>
            </div>
          </form>
          <Dialog.Close asChild>
            <button type="button" aria-label="Đóng hộp thoại sửa" disabled={pending} className={`${iconButton} absolute top-3 right-3 text-gray-600 hover:bg-gray-100`}>
              <X aria-hidden="true" size={16} />
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function DeleteUser({ user, onSuccess }: { user: User; onSuccess: (message: string) => void }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    startTransition(async () => {
      const result = await deleteUser(user.id);
      if (result.status === "success") {
        onSuccess(result.message);
        setOpen(false);
      } else {
        setError(result.message);
      }
    });
  }

  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => {
      if (pending) return;
      if (next) setError("");
      setOpen(next);
    }}>
      <AlertDialog.Trigger asChild>
        <button type="button" aria-label={`Xoá ${user.username}`} title="Xoá người dùng" className={`${iconButton} text-red-700 hover:bg-red-50 focus-visible:outline-red-600`}>
          <Trash2 aria-hidden="true" size={16} />
        </button>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <AlertDialog.Content className={`${dialogContent} max-w-md`}>
          <AlertDialog.Title className="text-lg font-semibold">Xoá người dùng</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm wrap-anywhere text-gray-600">
            Tài khoản <strong>{user.username}</strong>, các phiên đăng nhập và lịch sử kết nối của tài khoản sẽ bị xoá.
          </AlertDialog.Description>
          <form onSubmit={submit} className="mt-4 space-y-3">
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <div className="flex justify-end gap-2">
              <AlertDialog.Cancel asChild><button type="button" disabled={pending} className={cancelButton}>Hủy</button></AlertDialog.Cancel>
              <button type="submit" disabled={pending} className={`${button} bg-red-700 text-white hover:bg-red-800`}>
                {pending ? "Đang xoá…" : "Xoá"}
              </button>
            </div>
          </form>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
