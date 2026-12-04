"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { SquarePen, X } from "lucide-react";
import { useRouter } from "next/navigation";
import type { Item } from "@/lib/items";
import { ItemForm } from "./item-form";

export function EditItemDialog({
  item, open, disabled, editHref, detailHref, listPage,
}: {
  item: Item;
  open: boolean;
  disabled: boolean;
  editHref: string;
  detailHref: string;
  listPage: number;
}) {
  const router = useRouter();

  function changeOpen(next: boolean) {
    if (next) {
      router.push(editHref, { scroll: false });
    } else {
      router.replace(detailHref, { scroll: false });
    }
  }

  return (
    <Dialog.Root open={open && !disabled} onOpenChange={changeOpen}>
      <span className="inline-flex" title={disabled ? "Cần quyền sửa hàng hoá (items.update)" : undefined}>
        <Dialog.Trigger asChild>
          <button
            type="button"
            disabled={disabled}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-gray-950 px-3 text-sm font-medium text-white enabled:hover:bg-gray-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500"
          >
            <SquarePen aria-hidden="true" size={16} /> Sửa
          </button>
        </Dialog.Trigger>
      </span>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-[720px] -translate-1/2 overflow-y-auto rounded-lg border border-gray-200 bg-white p-6 shadow-lg">
          <Dialog.Title className="mb-4 pr-8 text-lg font-semibold">Sửa hàng hoá</Dialog.Title>
          <Dialog.Description className="sr-only">
            Cập nhật mã hàng, tên hàng và đơn vị tính.
          </Dialog.Description>
          <ItemForm key={item.id} item={item} listPage={listPage} onCancel={() => changeOpen(false)} />
          <Dialog.Close asChild>
            <button
              type="button"
              aria-label="Đóng hộp thoại sửa"
              className="absolute top-3 right-3 grid size-8 place-items-center rounded-md text-gray-600 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <X aria-hidden="true" size={16} />
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
