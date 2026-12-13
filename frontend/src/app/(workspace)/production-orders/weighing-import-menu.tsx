"use client";

import { FileDown, Upload } from "lucide-react";
import { Dialog, DropdownMenu } from "radix-ui";
import { useActionState, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { importProductionOrderMaterials } from "./actions";

const menuItem = "flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none data-highlighted:bg-gray-100";
const outline = "border border-gray-200 bg-white text-slate-900 hover:bg-gray-100";

export function WeighingImportMenu({ orderId }: { orderId: number }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger asChild>
          <Button ref={trigger} type="button" className={`${outline} size-8 p-0 shadow-xs has-[>svg]:px-0`} aria-label="Tải lên phiếu cân" title="Tải lên phiếu cân">
            <Upload aria-hidden="true" className="size-3.5" />
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" sideOffset={6} className="z-50 min-w-44 rounded-md border border-gray-200 bg-white p-1 shadow-md"
            onCloseAutoFocus={(event) => { if (open) event.preventDefault(); }}>
            <DropdownMenu.Item asChild className={menuItem}>
              <a href={`/api/production-orders/${orderId}/materials/template`} download>
                <FileDown aria-hidden="true" className="size-4 text-green-700" />
                Tải xuống biểu mẫu
              </a>
            </DropdownMenu.Item>
            <DropdownMenu.Item className={menuItem} onSelect={() => setOpen(true)}>
              <Upload aria-hidden="true" className="size-4 text-blue-700" />
              Tải biểu mẫu lên
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {open && <WeighingImportDialog orderId={orderId} onClose={() => setOpen(false)} restoreFocus={() => trigger.current?.focus()} />}
    </>
  );
}

function WeighingImportDialog({ orderId, onClose, restoreFocus }: {
  orderId: number;
  onClose: () => void;
  restoreFocus: () => void;
}) {
  const fileId = useId();
  const [state, submit, pending] = useActionState(
    (_previous: Awaited<ReturnType<typeof importProductionOrderMaterials>> | null, data: FormData) =>
      importProductionOrderMaterials(orderId, data),
    null,
  );

  return (
    <Dialog.Root open onOpenChange={(next) => { if (!next && !pending) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-lg -translate-1/2 overflow-y-auto rounded-lg border border-gray-200 bg-white p-6 shadow-lg"
          onCloseAutoFocus={(event) => { event.preventDefault(); restoreFocus(); }}>
          <Dialog.Title className="text-lg font-semibold">Tải biểu mẫu phiếu cân lên</Dialog.Title>
          <Dialog.Description className="mt-2 text-sm text-gray-600">
            Chọn tệp .xlsx theo mẫu, tối đa 500 dòng và 2 MB. Có thể gộp dọc ô Tên nguyên liệu và Số lượng thực xuất. Ghi hạn sử dụng theo dạng ngày/tháng/năm nếu có.
          </Dialog.Description>
          <form action={submit} className="mt-4 space-y-4">
            {state?.result ? (
              <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-800">
                {state.result.alreadyImported
                  ? "Tệp này đã được nhập vào phiếu cân."
                  : `Đã thêm ${state.result.materialCount} dòng nguyên liệu vào phiếu cân.`}
              </p>
            ) : (
              <div className="space-y-1.5">
                <label htmlFor={fileId} className="block text-sm font-medium">Tệp Excel</label>
                <Input id={fileId} name="file" type="file" accept=".xlsx" required disabled={pending} />
              </div>
            )}
            {state?.error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
            <div className="flex justify-end gap-2">
              <Dialog.Close asChild>
                <Button type="button" className={outline} disabled={pending}>{state?.result ? "Đóng" : "Hủy"}</Button>
              </Dialog.Close>
              {!state?.result && <Button type="submit" disabled={pending}>{pending ? "Đang nhập…" : "Nhập nguyên liệu"}</Button>}
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
