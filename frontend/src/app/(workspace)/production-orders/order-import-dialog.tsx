"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Upload, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ProductionOrderImportPreview } from "@/lib/production-orders";
import { confirmProductionOrderImport, previewProductionOrder } from "./actions";
import { formatBatchSize, MaterialsTable, OrderDate } from "./materials-table";

export function OrderImportDialog({ open, openHref, closeHref }: { open: boolean; openHref: string; closeHref: string }) {
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);
  return (
    <Dialog.Root open={open} onOpenChange={(next) => {
      if (next) router.push(openHref, { scroll: false });
      else router.replace(closeHref, { scroll: false });
    }}>
      <Dialog.Trigger asChild>
        <Button
          type="button"
          aria-label="Tải lên lệnh sản xuất"
          title="Tải lên lệnh sản xuất"
          className="size-8 border border-gray-200 bg-white p-0 text-slate-900 shadow-xs hover:bg-gray-50 has-[>svg]:px-0"
        >
          <Upload aria-hidden="true" className="size-3.5" />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <OrderImportForm key={attempt} onChooseAgain={() => setAttempt((value) => value + 1)} />
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function OrderImportForm({ onChooseAgain }: { onChooseAgain: () => void }) {
  const router = useRouter();
  const keyword = useSearchParams().get("q");
  const [preview, submit, pending] = useActionState(async (previous: ProductionOrderImportPreview | null, data: FormData) => {
    if (data.get("intent") !== "confirm") {
      const result = await previewProductionOrder(data);
      if (result.error) toast.error(result.error);
      return result.preview;
    }
    if (!previous) {
      toast.error("Hãy xem trước tệp rồi xác nhận nhập.");
      return null;
    }
    if (!previous.token) return previous;
    const result = await confirmProductionOrderImport(previous.token, keyword);
    if (typeof result === "string") toast.error(result);
    else {
      toast.success(`Đã nhập lệnh sản xuất và ${result.count} dòng nguyên liệu.`);
      router.push(result.href);
    }
    return previous;
  }, null);
  const showDescription = preview?.order.id === null;
  return (
    <Dialog.Content
      {...(!showDescription && { "aria-describedby": undefined })}
      className={`fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] -translate-1/2 overflow-y-auto rounded-lg border border-gray-200 bg-white p-6 shadow-lg ${preview ? "max-w-5xl" : "max-w-lg"}`}
      onEscapeKeyDown={(event) => { if (pending) event.preventDefault(); }}
      onInteractOutside={(event) => { if (pending) event.preventDefault(); }}
    >
      <Dialog.Title className="pr-8 text-lg font-semibold">{preview ? "Xem trước lệnh sản xuất" : "Tải lên lệnh sản xuất"}</Dialog.Title>
      {showDescription && (
        <Dialog.Description className="mt-2 text-sm text-gray-600">
          Kiểm tra thông tin trước khi tạo lệnh sản xuất và Phiếu cân.
        </Dialog.Description>
      )}
      <form action={submit} className="mt-4 space-y-4">
        <input type="hidden" name="intent" value={preview ? "confirm" : "preview"} />
        {preview ? <OrderImportPreview data={preview} /> : (
          <label className="grid gap-1.5 text-sm font-medium">
            Tệp Excel
            <input
              name="file"
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              required
              disabled={pending}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm file:mr-3 file:border-0 file:bg-transparent file:font-medium focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-50"
            />
          </label>
        )}
        {preview?.blockedReason && <p role="status" className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">{preview.blockedReason}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          {preview && <Button type="button" disabled={pending} onClick={onChooseAgain} className="border border-gray-200 bg-white text-gray-700 hover:bg-gray-50">Chọn tệp khác</Button>}
          <Dialog.Close asChild>
            <Button type="button" disabled={pending} className="border border-gray-200 bg-white text-gray-700 hover:bg-gray-50">Hủy</Button>
          </Dialog.Close>
          <Button type="submit" disabled={pending || preview?.token === null}>
            {preview ? (pending ? "Đang nhập…" : "Xác nhận nhập") : (pending ? "Đang đọc tệp…" : "Xem trước")}
          </Button>
        </div>
      </form>
      <Dialog.Close asChild>
        <button type="button" aria-label="Đóng hộp thoại" disabled={pending} className="absolute top-3 right-3 grid size-8 place-items-center rounded-md text-gray-600 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600">
          <X aria-hidden="true" size={16} />
        </button>
      </Dialog.Close>
    </Dialog.Content>
  );
}

function OrderImportPreview({ data: { order, materials } }: { data: ProductionOrderImportPreview }) {
  const fields = [
    ["Tên sản phẩm", order.product_name],
    ["Mã sản phẩm", `${order.product_code}${order.product_type ? ` (${order.product_type})` : ""}`],
    ["Mã lệnh", order.order_code],
    ["Số lô", order.batch_number],
    ["Cỡ lô", formatBatchSize(order.batch_size)],
    ["Đơn vị tính", order.unit],
    ["Ngày sản xuất", <OrderDate key="production-date" value={order.production_date} />],
    ["Hạn sử dụng", <OrderDate key="expiry-date" value={order.expiry_date} />],
  ] as const;

  return (
    <>
      <dl className="grid gap-3 rounded-md border border-gray-200 p-4 text-sm sm:grid-cols-2">
        {fields.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[minmax(7rem,1fr)_2fr] gap-2">
            <dt className="font-medium text-gray-700">{label}</dt>
            <dd className="min-w-0 wrap-anywhere">{value ?? "—"}</dd>
          </div>
        ))}
      </dl>
      <section aria-labelledby="preview-materials-title">
        <h3 id="preview-materials-title" className="text-sm font-semibold">Phiếu cân ({materials.length} dòng)</h3>
        <MaterialsTable materials={materials} className="max-h-[45vh]" />
      </section>
    </>
  );
}
