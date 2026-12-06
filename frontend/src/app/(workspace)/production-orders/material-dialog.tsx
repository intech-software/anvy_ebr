"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Plus, X } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { addProductionOrderMaterial } from "./actions";

const quantityPattern = "[0-9]{1,12}([.,][0-9]{1,6})?";
const fieldClass = "w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600";
const fields = [
  { name: "material_name", label: "Tên nguyên liệu", required: true, maxLength: 191 },
  { name: "batch_number", label: "Số lô", maxLength: 191 },
  { name: "planned_quantity", label: "Số lượng định mức", required: true, quantity: true },
  { name: "actual_issued_quantity", label: "Số lượng thực xuất", quantity: true },
  { name: "unit", label: "Đơn vị", required: true, maxLength: 191 },
  { name: "expiry_date", label: "Hạn sử dụng", type: "date" },
] as const;

export function MaterialDialog({ orderId }: { orderId: number }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError("");
    startTransition(async () => {
      const message = await addProductionOrderMaterial(orderId, data);
      if (message) setError(message);
      else setOpen(false);
    });
  }

  return (
    <Dialog.Root open={open} onOpenChange={(next) => {
      if (pending) return;
      setError("");
      setOpen(next);
    }}>
      <Dialog.Trigger asChild>
        <Button type="button" className="h-8 gap-1.5 px-2.5 py-0 text-xs has-[>svg]:px-2.5">
          <Plus aria-hidden="true" className="size-3.5" /> Thêm mới
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-lg -translate-1/2 overflow-y-auto rounded-lg border border-gray-200 bg-white p-6 shadow-lg">
          <Dialog.Title className="mb-4 px-8 text-center text-lg font-semibold">Thêm nguyên liệu</Dialog.Title>
          <Dialog.Description className="sr-only">Nhập thông tin nguyên liệu của phiếu cân.</Dialog.Description>
          <Dialog.Close asChild>
            <button type="button" disabled={pending} aria-label="Đóng hộp thoại" className="absolute top-3 right-3 grid size-8 place-items-center rounded-md text-gray-600 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600">
              <X aria-hidden="true" size={16} />
            </button>
          </Dialog.Close>
          <form onSubmit={submit}>
            <fieldset disabled={pending} className="space-y-3">
              {fields.map(({ name, label, ...field }) => (
                <label key={name} className="grid gap-1 text-sm font-medium">
                  {label}
                  <input
                    name={name}
                    type={"type" in field ? field.type : "text"}
                    inputMode={"quantity" in field ? "decimal" : undefined}
                    pattern={"quantity" in field ? quantityPattern : undefined}
                    maxLength={"maxLength" in field ? field.maxLength : undefined}
                    required={"required" in field}
                    className={fieldClass}
                  />
                </label>
              ))}
              <label className="grid gap-1 text-sm font-medium">
                Ghi chú
                <textarea name="notes" rows={2} maxLength={4000} className={fieldClass} />
              </label>
              {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
              <div className="flex justify-end gap-2">
                <Dialog.Close asChild>
                  <Button type="button" className="border border-gray-200 bg-white text-gray-700 hover:bg-gray-50">Hủy</Button>
                </Dialog.Close>
                <Button type="submit" disabled={pending}>{pending ? "Đang lưu…" : "Lưu"}</Button>
              </div>
            </fieldset>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
