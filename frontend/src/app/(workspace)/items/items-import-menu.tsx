"use client";

import * as Dialog from "@radix-ui/react-dialog";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { FileDown, Upload, X } from "lucide-react";
import { useActionState, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { ItemImportPreview } from "@/lib/items";
import { confirmItemsImport, previewItems } from "./actions";

const menuItem = "flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none data-highlighted:bg-gray-100";
const closeButton = "rounded-md border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50 disabled:opacity-50";

export function ItemsImportMenu() {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);

  return (
    <>
      <Dropdown.Root modal={false}>
        <Dropdown.Trigger asChild>
          <Button
            ref={trigger}
            type="button"
            aria-label="Tải lên"
            title="Tải lên"
            className="size-8 border border-gray-200 bg-white p-0 text-slate-900 shadow-xs hover:bg-gray-100 has-[>svg]:px-0"
          >
            <Upload aria-hidden="true" className="size-3.5" />
          </Button>
        </Dropdown.Trigger>
        <Dropdown.Portal>
          <Dropdown.Content
            align="end"
            sideOffset={6}
            className="z-50 min-w-44 rounded-md border border-gray-200 bg-white p-1 text-gray-900 shadow-md"
            onCloseAutoFocus={(event) => {
              if (open) event.preventDefault();
            }}
          >
            <Dropdown.Item asChild>
              <a href="/api/items/template" download className={menuItem}>
                <FileDown aria-hidden="true" className="size-4 text-green-700" />
                Tải template Excel
              </a>
            </Dropdown.Item>
            <Dropdown.Item onSelect={() => setOpen(true)} className={menuItem}>
              <Upload aria-hidden="true" className="size-4 text-blue-700" />
              Tải lên
            </Dropdown.Item>
          </Dropdown.Content>
        </Dropdown.Portal>
      </Dropdown.Root>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
          <ItemsImportForm key={attempt} onClose={() => trigger.current?.focus()} onChooseAgain={() => setAttempt((value) => value + 1)} />
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

const initialState: {
  preview: ItemImportPreview | null;
  error: { message: string; errors?: { row: number; message: string }[] } | null;
  count: number | null;
} = { preview: null, error: null, count: null };

function ItemsImportForm({ onClose, onChooseAgain }: { onClose: () => void; onChooseAgain: () => void }) {
  const fileId = useId();
  const [{ preview, error, count }, submit, pending] = useActionState(async (previous: typeof initialState, data: FormData) => {
    if (data.get("intent") === "confirm") {
      if (!previous.preview?.token) return previous;
      const result = await confirmItemsImport(previous.preview.token);
      return result.status === "success" ? { ...initialState, count: result.count } : { ...previous, error: result };
    }
    const result = await previewItems(data);
    return result.status === "preview" ? { ...initialState, preview: result.preview } : { ...initialState, error: result };
  }, initialState);
  const success = count !== null;
  const eligible = preview?.rows.filter((row) => row.status === "eligible").length ?? 0;

  return (
    <Dialog.Content
      className={`fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] -translate-1/2 overflow-y-auto rounded-lg border border-gray-200 bg-white p-6 shadow-lg ${preview ? "max-w-6xl" : "max-w-lg"}`}
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        onClose();
      }}
      onEscapeKeyDown={(event) => { if (pending) event.preventDefault(); }}
      onInteractOutside={(event) => { if (pending) event.preventDefault(); }}
    >
      <Dialog.Title className="pr-8 text-lg font-semibold">
        {success ? "Kết quả nhập hàng hoá" : preview ? "Xem trước danh mục hàng hoá" : "Tải lên danh mục hàng hoá"}
      </Dialog.Title>
      <Dialog.Description className="mt-2 text-sm text-gray-600">
        {success ? "Danh mục đã được cập nhật." : preview
          ? eligible ? `Khi xác nhận, hệ thống sẽ nhập ${eligible} dòng đủ điều kiện.` : "Tệp này không có dòng nào đủ điều kiện nhập."
          : "Chọn tệp .xlsx theo mẫu, tối đa 500 dòng và 2 MB. Nhập BTP hoặc TP ở cột loại hàng hoá, hoặc để trống nếu chưa phân loại."}
      </Dialog.Description>
      <form action={submit} className="mt-4 space-y-4">
        <input type="hidden" name="intent" value={preview ? "confirm" : "preview"} />
        {preview ? <ItemsPreview preview={preview} /> : !success && (
          <div className="space-y-1.5">
            <label htmlFor={fileId} className="block text-sm font-medium">Tệp Excel</label>
            <input
              id={fileId}
              name="file"
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              disabled={pending}
              required
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-50"
            />
          </div>
        )}
        {success && <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-800">Đã nhập {count} hàng hoá.</p>}
        {error && (
          <div role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
            <p>{error.message}</p>
            {error.errors?.length ? (
              <ul className="mt-2 max-h-40 list-disc space-y-1 overflow-y-auto pl-5">
                {error.errors.map(({ row, message }) => <li key={row}>Dòng {row}. {message}</li>)}
              </ul>
            ) : null}
          </div>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          {preview && <button type="button" disabled={pending} onClick={onChooseAgain} className={closeButton}>Chọn tệp khác</button>}
          <Dialog.Close asChild>
            <button type="button" disabled={pending} className={closeButton}>{success ? "Đóng" : "Hủy"}</button>
          </Dialog.Close>
          {!success && (
            <Button type="submit" disabled={pending || preview?.token === null}>
              {preview ? (pending ? "Đang nhập…" : "Xác nhận nhập") : (pending ? "Đang đọc tệp…" : "Xem trước")}
            </Button>
          )}
        </div>
      </form>
      <Dialog.Close asChild>
        <button type="button" aria-label="Đóng hộp thoại" disabled={pending} className="absolute top-3 right-3 grid size-8 place-items-center rounded-md text-gray-600 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-50">
          <X aria-hidden="true" size={16} />
        </button>
      </Dialog.Close>
    </Dialog.Content>
  );
}

const statuses = {
  eligible: { label: "Có thể nhập", className: "bg-green-50 text-green-800" },
  duplicate: { label: "Bị trùng", className: "bg-amber-50 text-amber-800" },
  invalid: { label: "Không hợp lệ", className: "bg-red-50 text-red-800" },
} as const;

const columns = [
  ["item_type", "Loại hàng"], ["item_name", "Tên hàng"], ["unit", "Đơn vị"],
  ["packaging_spec", "Quy cách đóng gói"], ["carton_size", "Cỡ thùng carton"], ["shelf_life_months", "Hạn dùng (tháng)"],
] as const;

function ItemsPreview({ preview: { rows } }: { preview: ItemImportPreview }) {
  const cell = "px-3 py-2 align-top";
  return (
    <>
      <ul aria-label="Tổng hợp trạng thái" className="flex flex-wrap gap-2 text-sm">
        {Object.entries(statuses).map(([status, { label, className }]) => (
          <li key={status} className={`rounded-md px-2.5 py-1 font-medium ${className}`}>
            {label} · {rows.filter((row) => row.status === status).length}
          </li>
        ))}
      </ul>
      <div className="max-h-[45vh] overflow-auto rounded-md border border-gray-200">
        <table aria-label="Kết quả kiểm tra hàng hoá theo dòng Excel" className="w-full min-w-[1040px] text-left text-sm">
          <thead className="sticky top-0 bg-gray-50">
            <tr>
              <th scope="col" className={cell}>Dòng</th>
              <th scope="col" className={cell}>Mã hàng</th>
              <th scope="col" className={cell}>Trạng thái</th>
              {columns.map(([key, label]) => <th key={key} scope="col" className={cell}>{label}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ number, values, status, message }) => (
              <tr key={number} className="border-t border-gray-200">
                <td className={`${cell} tabular-nums text-gray-500`}>{number}</td>
                <td className={`${cell} min-w-28 max-w-48 font-medium wrap-anywhere`}>{values.item_code || "—"}</td>
                <td className={`${cell} min-w-48`}>
                  <span className={`inline-block rounded-md px-2 py-1 text-xs font-medium ${statuses[status].className}`}>{statuses[status].label}</span>
                  {message && <p className="mt-1 text-xs text-gray-600">{message}</p>}
                </td>
                {columns.map(([key]) => (
                  <td key={key} className={`${cell} max-w-48 wrap-anywhere`}>
                    {values[key] || (key === "item_type" && status !== "invalid" ? "Chưa phân loại" : "—")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
