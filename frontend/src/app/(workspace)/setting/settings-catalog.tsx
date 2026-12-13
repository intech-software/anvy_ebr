"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ChevronRight, Plus, RefreshCw, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition, type FormEvent, type ReactNode } from "react";
import type { SettingsFormState } from "./actions";

const buttonClass =
  "inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50";
const outlineButton = `${buttonClass} border border-gray-200 bg-white hover:bg-gray-50`;
const primaryButton = `${buttonClass} bg-slate-900 text-white hover:bg-slate-700`;

type CatalogProps<Key extends string, Row extends Record<Key, string | null>> = {
  title: string;
  rows: Row[] | null;
  rowKey: keyof Row;
  columns: { key: Key; label: string; width?: string }[];
  keyword: string;
  addAction: (data: FormData) => Promise<SettingsFormState>;
  addDisabled?: boolean;
  children: ReactNode;
  notice?: ReactNode;
  directory?: { href: string; renderRow: (row: Row) => ReactNode };
  feedback?: string;
};

export function SettingsCatalog<Key extends string, Row extends Record<Key, string | null>>({
  title, rows, rowKey, columns, keyword, addAction, addDisabled, children, notice, directory, feedback,
}: CatalogProps<Key, Row>) {
  const router = useRouter();
  const titleId = useId();
  const subject = title.toLocaleLowerCase("vi");
  const addLabel = `Thêm ${subject}`;
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [initialPassword, setInitialPassword] = useState<string | null>(null);
  const [refreshing, startRefresh] = useTransition();
  const [saving, startSave] = useTransition();
  const query = keyword.toLocaleLowerCase("vi");
  const visibleRows = rows?.filter((row) =>
    columns.some(({ key }) => row[key]?.normalize("NFC").toLocaleLowerCase("vi").includes(query)),
  ) ?? [];

  function changeOpen(next: boolean) {
    if (saving) return;
    setInitialPassword(null);
    if (next) {
      setError("");
      setMessage("");
    }
    setOpen(next);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError("");
    startSave(async () => {
      const result = await addAction(data);
      if (result.status === "success") {
        setMessage(result.message);
        if (result.initialPassword) setInitialPassword(result.initialPassword);
        else setOpen(false);
      } else {
        setError(result.message);
      }
    });
  }

  return (
    <Dialog.Root open={open} onOpenChange={changeOpen}>
      <section aria-labelledby={titleId} className={`min-w-0 overflow-hidden rounded-lg border border-gray-200 bg-white ${directory ? "flex h-full flex-col" : ""}`}>
        <header className={`shrink-0 space-y-3 border-b border-gray-200 ${directory ? "px-3 py-2" : "p-4"}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            {directory ? (
              <h2 id={titleId} className="flex items-center gap-2 text-sm font-semibold">
                <ChevronRight aria-hidden="true" className="size-4 text-gray-500" />
                <Link href={directory.href} scroll={false} className="hover:underline">{title}</Link>
              </h2>
            ) : <h2 id={titleId} className="text-xl font-semibold">{title}</h2>}
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={`Tải lại danh sách ${subject}`}
                title="Tải lại"
                disabled={refreshing}
                onClick={() => startRefresh(() => router.refresh())}
                className={`${outlineButton} w-9 px-0`}
              >
                <RefreshCw aria-hidden="true" className={`size-4 ${refreshing ? "motion-safe:animate-spin" : ""}`} />
              </button>
              <Dialog.Trigger asChild>
                <button type="button" disabled={addDisabled} className={primaryButton}>
                  <Plus aria-hidden="true" className="size-4" />
                  {directory ? "Thêm mới" : addLabel}
                </button>
              </Dialog.Trigger>
            </div>
          </div>
          {(feedback || message) && <p role="status" className="text-sm text-green-700">{feedback || message}</p>}
        </header>

        <div aria-busy={refreshing} className={directory ? "min-h-0 flex-1 overflow-auto p-2" : "p-4"}>
          {notice}
          {rows === null ? (
            <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              Không thể tải danh sách {subject}.
            </p>
          ) : directory ? (
            visibleRows.length ? (
              <ul className="space-y-1">
                {visibleRows.map((row) => <li key={String(row[rowKey])}>{directory.renderRow(row)}</li>)}
              </ul>
            ) : (
              <p className="p-4 text-center text-sm text-gray-600">{query ? `Không tìm thấy ${subject} phù hợp.` : `Chưa có ${subject}.`}</p>
            )
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full table-fixed text-left text-sm">
                <thead className="border-b border-gray-200">
                  <tr>
                    {columns.map(({ key, label, width }) => (
                      <th key={key} scope="col" style={{ width }} className="px-2 py-2 font-medium">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {visibleRows.length ? visibleRows.map((row) => (
                    <tr key={String(row[rowKey])} className="align-top hover:bg-gray-50">
                      {columns.map(({ key }, index) => (
                        <td key={key} className={`wrap-break-word px-2 py-3 ${index === 0 ? "font-medium" : "text-gray-600"}`}>
                          {row[key] || "—"}
                        </td>
                      ))}
                    </tr>
                  )) : (
                    <tr>
                    <td colSpan={columns.length} className="h-32 px-2 text-center text-gray-600">
                        {query ? `Không tìm thấy ${subject} phù hợp.` : `Chưa có ${subject}.`}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <Dialog.Content className={`fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] -translate-1/2 overflow-y-auto rounded-lg border border-gray-200 bg-white p-6 shadow-lg ${columns.length > 2 ? "max-w-xl" : "max-w-lg"}`}>
          <Dialog.Title className={`mb-4 text-lg font-semibold ${directory ? "px-6 text-center" : "pr-8"}`}>{initialPassword ? message : addLabel}</Dialog.Title>
          {initialPassword ? (
            <div className="space-y-4">
              <Dialog.Description className="text-sm text-gray-700">Lưu lại mật khẩu đăng nhập ban đầu trước khi đóng.</Dialog.Description>
              <code className="block rounded-md bg-gray-100 p-3 text-sm wrap-anywhere select-all">{initialPassword}</code>
              <div className="flex justify-end">
                <Dialog.Close asChild><button type="button" className={primaryButton}>Đóng</button></Dialog.Close>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <Dialog.Description className="sr-only">Điền thông tin để thêm {subject}.</Dialog.Description>
              {children}
              {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
              <div className="flex flex-wrap justify-end gap-2">
                <Dialog.Close asChild>
                  <button type="button" disabled={saving} className={outlineButton}>Hủy</button>
                </Dialog.Close>
                <button type="submit" disabled={saving} className={primaryButton}>
                  {saving ? "Đang lưu…" : "Lưu"}
                </button>
              </div>
            </form>
          )}
          <Dialog.Close asChild>
            <button
              type="button"
              aria-label="Đóng hộp thoại"
              disabled={saving}
              className="absolute top-3 right-3 grid size-8 place-items-center rounded-md text-gray-600 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-50"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
