"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Plus, RefreshCw, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition, type FormEvent, type ReactNode } from "react";
import type { SettingsFormState } from "./actions";

const buttonClass =
  "inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50";
const outlineButton = `${buttonClass} border border-gray-200 bg-white hover:bg-gray-50`;
const primaryButton = `${buttonClass} bg-slate-900 text-white hover:bg-slate-700`;
const fieldClass =
  "w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600";

type CatalogProps<Key extends string, Row extends Record<Key, string | null>> = {
  title: string;
  rows: Row[] | null;
  rowKey: keyof Row;
  columns: { key: Key; label: string; width?: string }[];
  searchPlaceholder: string;
  addAction: (data: FormData) => Promise<SettingsFormState>;
  addDisabled?: boolean;
  children: ReactNode;
  notice?: ReactNode;
  rowActions?: (row: Row, onSuccess: (message: string) => void) => ReactNode;
};

export function SettingsCatalog<Key extends string, Row extends Record<Key, string | null>>({
  title, rows, rowKey, columns, searchPlaceholder, addAction, addDisabled, children, notice, rowActions,
}: CatalogProps<Key, Row>) {
  const router = useRouter();
  const titleId = useId();
  const subject = title.toLocaleLowerCase("vi");
  const addLabel = `Thêm ${subject}`;
  const [keyword, setKeyword] = useState("");
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [refreshing, startRefresh] = useTransition();
  const [saving, startSave] = useTransition();
  const query = keyword.trim().toLocaleLowerCase("vi");
  const visibleRows = rows?.filter((row) =>
    columns.some(({ key }) => row[key]?.toLocaleLowerCase("vi").includes(query)),
  ) ?? [];

  function changeOpen(next: boolean) {
    if (saving) return;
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
        setOpen(false);
      } else {
        setError(result.message);
      }
    });
  }

  return (
    <Dialog.Root open={open} onOpenChange={changeOpen}>
      <section aria-labelledby={titleId} className="min-w-0 overflow-hidden rounded-lg border border-gray-200 bg-white">
        <header className="space-y-3 border-b border-gray-200 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id={titleId} className="text-xl font-semibold">{title}</h2>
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
                  {addLabel}
                </button>
              </Dialog.Trigger>
            </div>
          </div>
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-500" />
            <input
              type="search"
              aria-label={`Tìm ${subject}`}
              placeholder={searchPlaceholder}
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              className={`${fieldClass} pl-9`}
            />
          </div>
          {message && <p role="status" className="text-sm text-green-700">{message}</p>}
        </header>

        <div aria-busy={refreshing} className="p-4">
          {notice}
          {rows === null ? (
            <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              Không thể tải danh sách {subject}.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className={`w-full table-fixed text-left text-sm ${rowActions ? "min-w-2xl" : columns.length > 2 ? "min-w-xl" : ""}`}>
                <thead className="border-b border-gray-200">
                  <tr>
                    {columns.map(({ key, label, width }) => (
                      <th key={key} scope="col" style={{ width }} className="px-2 py-2 font-medium">
                        {label}
                      </th>
                    ))}
                    {rowActions && <th scope="col" className="w-24 px-2 py-2 text-right font-medium">Thao tác</th>}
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
                      {rowActions && <td className="px-2 py-2">{rowActions(row, setMessage)}</td>}
                    </tr>
                  )) : (
                    <tr>
                    <td colSpan={columns.length + (rowActions ? 1 : 0)} className="h-32 px-2 text-center text-gray-600">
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
          <Dialog.Title className="mb-4 pr-8 text-lg font-semibold">{addLabel}</Dialog.Title>
          <Dialog.Description className="sr-only">
            Điền thông tin để thêm {subject}.
          </Dialog.Description>
          <form onSubmit={submit} className="space-y-4">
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
