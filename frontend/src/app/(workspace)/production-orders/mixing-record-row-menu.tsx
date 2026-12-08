"use client";

import { EllipsisVertical, Loader2, Trash2 } from "lucide-react";
import { AlertDialog, DropdownMenu } from "radix-ui";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { deleteMixingRecord } from "./mixing-record-actions";

export function MixingRecordRowMenu({ orderId, recordId, description }: {
  orderId: number; recordId: number; description: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const openingConfirmation = useRef(false);

  function confirmDelete() {
    setError("");
    startTransition(async () => {
      try {
        const error = await deleteMixingRecord(orderId, recordId);
        if (error) setError(error);
        else setOpen(false);
      } catch {
        setError("Không thể xóa phiếu pha chế. Vui lòng thử lại.");
      }
    });
  }

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <Button ref={menuTrigger} type="button" aria-label="Thao tác phiếu pha chế" title="Thao tác phiếu pha chế"
            className="size-8 bg-transparent p-0 text-gray-700 hover:bg-gray-100 has-[>svg]:px-0">
            <EllipsisVertical aria-hidden="true" />
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" sideOffset={4}
            className="z-30 min-w-32 rounded-md border border-gray-200 bg-white p-1 shadow-md"
            onCloseAutoFocus={(event) => {
              if (openingConfirmation.current) event.preventDefault();
              openingConfirmation.current = false;
            }}>
            <DropdownMenu.Item className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm text-red-700 outline-none data-highlighted:bg-red-50"
              onSelect={() => {
                openingConfirmation.current = true;
                setError("");
                setOpen(true);
              }}>
              <Trash2 aria-hidden="true" className="size-4" /> Xóa
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      <AlertDialog.Root open={open} onOpenChange={(next) => { if (!pending) setOpen(next); }}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
          <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-md -translate-1/2 overflow-y-auto rounded-lg border border-gray-200 bg-white p-6 shadow-lg"
            onCloseAutoFocus={(event) => { event.preventDefault(); menuTrigger.current?.focus(); }}>
            <AlertDialog.Title className="text-lg font-semibold">Xóa phiếu pha chế</AlertDialog.Title>
            <AlertDialog.Description className="mt-2 text-sm text-gray-600">
              Toàn bộ giai đoạn, bước thực hiện và hình ảnh của phiếu sẽ bị xóa. Thao tác này không thể hoàn tác.
            </AlertDialog.Description>
            <p className="mt-4 rounded-md border border-gray-200 bg-gray-50 p-3 text-sm font-medium wrap-anywhere">{description}</p>
            {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <AlertDialog.Cancel asChild>
                <Button type="button" disabled={pending} className="border border-gray-200 bg-white text-gray-700 hover:bg-gray-50">Hủy</Button>
              </AlertDialog.Cancel>
              <Button type="button" disabled={pending} onClick={confirmDelete} className="bg-red-600 text-white hover:bg-red-700">
                {pending ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Trash2 aria-hidden="true" />}
                {pending ? "Đang xóa…" : "Xóa phiếu"}
              </Button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  );
}
