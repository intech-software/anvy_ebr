"use client";

import { AlertDialog as Dialog } from "radix-ui";
import { Trash2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import { toast } from "sonner";
import { deleteItem } from "./actions";

export function DeleteItemDialog({
  id, name, listPage,
}: {
  id: number;
  name: string;
  listPage: number;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label="Xoá hàng hoá"
          title="Xoá hàng hoá"
          className="grid size-9 place-items-center rounded-md text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-600"
        >
          <Trash2 size={17} aria-hidden="true" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%_-_2rem)] max-w-md -translate-1/2 rounded-lg border border-gray-200 bg-white p-6 shadow-lg">
          <Dialog.Title className="text-lg font-semibold">Xoá hàng hoá</Dialog.Title>
          <Dialog.Description className="mt-2 text-sm wrap-anywhere text-gray-600">
            Xác nhận xoá hàng hoá <strong>{name}</strong> khỏi danh mục.
          </Dialog.Description>
          <DeleteForm id={id} listPage={listPage} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function DeleteForm({ id, listPage }: { id: number; listPage: number }) {
  const router = useRouter();
  const keyword = useSearchParams().get("q");
  const [, submit, pending] = useActionState(async () => {
    const result = await deleteItem(id, listPage, keyword);
    if (typeof result === "string") toast.error(result);
    else {
      toast.success("Đã xoá hàng hoá.");
      router.push(result.href);
    }
    return null;
  }, null);
  return (
    <form action={submit} className="mt-4 space-y-3">
      <div className="flex justify-end gap-2">
        <Dialog.Cancel asChild>
          <button type="button" disabled={pending} className="rounded-md border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50 disabled:opacity-50">
            Hủy
          </button>
        </Dialog.Cancel>
        <button type="submit" disabled={pending} className="rounded-md bg-red-700 px-3 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50">
          {pending ? "Đang xoá…" : "Xoá"}
        </button>
      </div>
    </form>
  );
}
