"use client";

import * as Dialog from "@radix-ui/react-dialog";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { FileDown, Upload, X } from "lucide-react";
import { useActionState, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { importItems } from "./actions";

const menuItem = "flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none data-highlighted:bg-gray-100";
const closeButton = "rounded-md border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50 disabled:opacity-50";

export function ItemsImportMenu() {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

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
          <ItemsImportForm onClose={() => trigger.current?.focus()} />
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

function ItemsImportForm({ onClose }: { onClose: () => void }) {
  const fileId = useId();
  const [result, submit, pending] = useActionState(importItems, null);
  const success = result?.status === "success";

  return (
    <Dialog.Content
      className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-lg -translate-1/2 overflow-y-auto rounded-lg border border-gray-200 bg-white p-6 shadow-lg"
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        onClose();
      }}
      onEscapeKeyDown={(event) => { if (pending) event.preventDefault(); }}
      onInteractOutside={(event) => { if (pending) event.preventDefault(); }}
    >
      <Dialog.Title className="pr-8 text-lg font-semibold">Tải lên danh mục hàng hoá</Dialog.Title>
      <Dialog.Description className="mt-2 text-sm text-gray-600">
        Chọn tệp .xlsx đã điền theo mẫu, tối đa 500 dòng và 2 MB. Nhập BTP hoặc TP ở cột loại hàng hoá, hoặc để trống nếu chưa phân loại.
      </Dialog.Description>
      <form action={submit} className="mt-4 space-y-4">
        {!success && (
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
        {success && <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-800">Đã nhập {result.count} hàng hoá.</p>}
        {result?.status === "error" && (
          <div role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
            <p>{result.message}</p>
            {result.errors?.length ? (
              <ul className="mt-2 max-h-40 list-disc space-y-1 overflow-y-auto pl-5">
                {result.errors.map(({ row, message }) => <li key={row}>Dòng {row}. {message}</li>)}
              </ul>
            ) : null}
          </div>
        )}
        <div className="flex justify-end gap-2">
          <Dialog.Close asChild>
            <button type="button" disabled={pending} className={closeButton}>{success ? "Đóng" : "Hủy"}</button>
          </Dialog.Close>
          {!success && <Button type="submit" disabled={pending}>{pending ? "Đang nhập…" : "Nhập hàng hoá"}</Button>}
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
