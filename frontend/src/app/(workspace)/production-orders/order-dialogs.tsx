"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { AlertDialog } from "radix-ui";
import { LockKeyhole, Plus, SquarePen, Trash2, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useActionState, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { OrderProductPage, ProductionOrder } from "@/lib/production-orders";
import { completeProductionOrder, deleteProductionOrder } from "./actions";
import { orderActionLayout } from "./order-action";
import { OrderForm } from "./order-form";

const overlayClass = "fixed inset-0 z-40 bg-black/45";
const contentClass = "fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] -translate-1/2 overflow-y-auto rounded-lg border border-gray-200 bg-white p-6 shadow-lg";

export function OrderDialog({
  order, listPage, initialProducts, open, openHref, closeHref,
}: {
  order?: ProductionOrder;
  listPage: number;
  initialProducts: OrderProductPage | null;
  open: boolean;
  openHref: string;
  closeHref: string;
}) {
  const router = useRouter();
  function changeOpen(next: boolean) {
    if (next) router.push(openHref, { scroll: false });
    else router.replace(closeHref, { scroll: false });
  }

  return (
    <Dialog.Root open={open} onOpenChange={changeOpen}>
      <Dialog.Trigger asChild>
        <Button type="button" className="h-8 gap-1.5 px-2.5 py-0 text-xs has-[>svg]:px-2.5">
          {order ? <><SquarePen aria-hidden="true" className="size-3.5" /> Sửa</> : <><Plus aria-hidden="true" className="size-3.5" /> Thêm mới</>}
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={overlayClass} />
        <Dialog.Content
          className={`${contentClass} max-w-[640px]`}
          onEscapeKeyDown={(event) => {
            // Let the combobox dismiss its own popup before closing the dialog.
            if (event.target instanceof HTMLElement && event.target.closest('[role="dialog"]')?.querySelector('[role="combobox"][aria-expanded="true"]')) {
              event.preventDefault();
            }
          }}
        >
          <Dialog.Title className="mb-4 px-8 text-center text-lg font-semibold">
            {order ? "Sửa lệnh sản xuất" : "Thêm lệnh sản xuất"}
          </Dialog.Title>
          <Dialog.Description className="sr-only">{order ? "Cập nhật thông tin lô." : "Chọn sản phẩm và nhập thông tin lô."}</Dialog.Description>
          <OrderForm order={order} listPage={listPage} initialProducts={initialProducts} onCancel={() => changeOpen(false)} />
          <Dialog.Close asChild>
            <button type="button" aria-label="Đóng hộp thoại" className="absolute top-3 right-3 grid size-8 place-items-center rounded-md text-gray-600 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600">
              <X aria-hidden="true" size={16} />
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function CompleteOrderDialog({ orderId, batchNumber, toolbar = false }: { orderId: number; batchNumber: string; toolbar?: boolean }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    startTransition(async () => {
      try {
        const message = await completeProductionOrder(orderId);
        if (message) {
          setError(message);
          return;
        }
        setOpen(false);
        toast.success("Đã kết thúc sản xuất.");
      } catch {
        setError("Chưa nhận được xác nhận từ máy chủ. Vui lòng thử lại.");
      }
    });
  }

  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => {
      if (!pending) {
        setError(null);
        setOpen(next);
      }
    }}>
      <AlertDialog.Trigger asChild>
        <button type="button" aria-label={`Kết thúc sản xuất lô ${batchNumber}`}
          className={`rounded-md text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-700 ${toolbar ? orderActionLayout : "inline-flex items-center gap-1 px-1 py-0.5 text-right text-xs font-medium"}`}>
          {toolbar ? (
            <span className="grid size-10 place-items-center rounded-full bg-red-700 text-white">
              <LockKeyhole aria-hidden="true" className="size-5" />
            </span>
          ) : <LockKeyhole aria-hidden="true" className="size-3 shrink-0" />}
          Kết thúc sản xuất
        </button>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={overlayClass} />
        <AlertDialog.Content className={`${contentClass} max-w-md`}>
          <AlertDialog.Title className="text-lg font-semibold">Kết thúc sản xuất</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm wrap-anywhere text-gray-600">
            Sau khi kết thúc lô <strong>{batchNumber}</strong>, hồ sơ chuyển sang chế độ chỉ xem. Thao tác này khóa việc nhập hoặc chỉnh sửa dữ liệu, chụp ảnh cân, kiểm tra vệ sinh và ghi phiếu pha chế.
          </AlertDialog.Description>
          <form onSubmit={confirm} aria-busy={pending} className="mt-4 space-y-3">
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              <AlertDialog.Cancel asChild><Button type="button" className="border border-gray-200 bg-white text-gray-700 hover:bg-gray-50" disabled={pending}>Hủy</Button></AlertDialog.Cancel>
              <Button type="submit" disabled={pending}>{pending ? "Đang kết thúc…" : "Xác nhận kết thúc"}</Button>
            </div>
          </form>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

export function DeleteOrderDialog({ order, listPage }: { order: ProductionOrder; listPage: number }) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger asChild>
        <button type="button" aria-label="Xoá lệnh sản xuất" title="Xoá lệnh sản xuất" className="grid size-9 place-items-center rounded-md text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-600">
          <Trash2 aria-hidden="true" size={17} />
        </button>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={overlayClass} />
        <AlertDialog.Content className={`${contentClass} max-w-md`}>
          <AlertDialog.Title className="text-lg font-semibold">Xoá lệnh sản xuất</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm wrap-anywhere text-gray-600">
            Xác nhận xoá lệnh sản xuất của lô <strong>{order.batch_number}</strong>.
          </AlertDialog.Description>
          <DeleteOrderForm id={order.id} listPage={listPage} />
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

function DeleteOrderForm({ id, listPage }: { id: number; listPage: number }) {
  const router = useRouter();
  const keyword = useSearchParams().get("q");
  const [, submit, pending] = useActionState(async () => {
    const result = await deleteProductionOrder(id, listPage, keyword);
    if (typeof result === "string") toast.error(result);
    else {
      toast.success("Đã xoá lệnh sản xuất.");
      router.push(result.href);
    }
    return null;
  }, null);
  return (
    <form action={submit} className="mt-4 space-y-3">
      <div className="flex justify-end gap-2">
        <AlertDialog.Cancel asChild>
          <button type="button" disabled={pending} className="rounded-md border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50 disabled:opacity-50">Hủy</button>
        </AlertDialog.Cancel>
        <button type="submit" disabled={pending} className="rounded-md bg-red-700 px-3 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50">
          {pending ? "Đang xoá…" : "Xoá"}
        </button>
      </div>
    </form>
  );
}
