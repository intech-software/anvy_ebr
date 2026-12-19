"use client";

import { Pencil, Trash2 } from "lucide-react";
import { AlertDialog } from "radix-ui";
import { useId, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ProductionOrderImportPreview, ProductionOrderMaterial } from "@/lib/production-orders";
import { deleteProductionOrderMaterial, updateProductionOrderMaterial } from "./actions";
import { formatBatchSize, OrderDate } from "./material-format";
import { WeighingPhotosDialog, WeighingPhotoThumbnail } from "./weighing-photos-dialog";

export type Material = ProductionOrderImportPreview["materials"][number] & Partial<Pick<ProductionOrderMaterial, "id" | "photo_count" | "photo_previews">>;

const secondary = "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50";
const rowButton = "h-8 gap-1 px-2 text-xs has-[>svg]:px-2";
const input = "h-8 px-2";

export function MaterialRow({ material, orderId, readOnly, canUpdate, canDelete, cellClass, quantityRows }: {
  material: Material;
  orderId?: number;
  readOnly: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  cellClass: string;
  quantityRows?: number;
}) {
  const formId = useId();
  const [mode, setMode] = useState<"edit" | "delete" | null>(null);
  const [pending, startTransition] = useTransition();
  const { id: materialId, material_name: name, batch_number: batch } = material;
  const editing = canUpdate && mode === "edit";
  const previews = material.photo_previews ?? [];
  const morePhotos = (material.photo_count ?? 0) - previews.length;

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canUpdate || pending || orderId === undefined || materialId === undefined) return;
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      try {
        const error = await updateProductionOrderMaterial(orderId, materialId, data);
        if (error) return void toast.error(error);
        setMode(null);
        toast.success("Đã cập nhật nguyên liệu.");
      } catch {
        toast.error("Không thể lưu thay đổi. Vui lòng thử lại.");
      }
    });
  }

  function remove() {
    if (!canDelete || pending || orderId === undefined || materialId === undefined) return;
    startTransition(async () => {
      try {
        const error = await deleteProductionOrderMaterial(orderId, materialId);
        if (error) return void toast.error(error);
        setMode(null);
        toast.success("Đã xóa nguyên liệu khỏi phiếu cân.");
      } catch {
        toast.error("Không thể xóa nguyên liệu. Vui lòng thử lại.");
      }
    });
  }

  const fieldProps = { form: formId, disabled: pending, className: input };
  return (
    <tr className={orderId === undefined ? undefined : "hover:bg-gray-50 focus-within:bg-gray-50"}>
      <td className={`${cellClass} wrap-anywhere`}>
        {editing ? <Input {...fieldProps} name="material_name" aria-label="Tên nguyên liệu" defaultValue={name} maxLength={191} required autoFocus />
          : !readOnly && orderId !== undefined && materialId !== undefined
            ? <WeighingPhotosDialog orderId={orderId} material={{ id: materialId, material_name: name, batch_number: batch }} />
            : name}
      </td>
      <td className={`${cellClass} wrap-anywhere`}>
        {editing ? <Input {...fieldProps} name="batch_number" aria-label="Số lô" defaultValue={batch ?? ""} maxLength={191} /> : batch ?? "—"}
      </td>
      {quantityRows !== undefined && (
        <td rowSpan={quantityRows} className={`${cellClass} text-center align-middle ${orderId === undefined ? "whitespace-nowrap" : "wrap-anywhere tabular-nums"}`}>
          {editing ? (
            <Input {...fieldProps} name="actual_export_quantity" aria-label="Số lượng thực xuất" inputMode="decimal" maxLength={23}
              pattern="[+\x2D]?[0-9]{1,15}([.,][0-9]{1,6})?" title="Nhập số có tối đa 15 chữ số phần nguyên và 6 chữ số thập phân."
              defaultValue={material.actual_export_quantity ?? ""} />
          ) : material.actual_export_quantity === null ? "—" : formatBatchSize(material.actual_export_quantity)}
        </td>
      )}
      <td className={`${cellClass} wrap-anywhere`}>
        {editing ? <Input {...fieldProps} name="unit" aria-label="Đơn vị tính" defaultValue={material.unit ?? ""} maxLength={191} /> : material.unit ?? "—"}
      </td>
      <td className={`${cellClass} whitespace-nowrap`}>
        {editing ? <Input {...fieldProps} name="expiry_date" aria-label="Hạn sử dụng" type="date" min="1000-01-01" defaultValue={material.expiry_date ?? ""} /> : <OrderDate value={material.expiry_date} />}
      </td>
      {orderId !== undefined && (
        <>
          <td className={cellClass}>
            {materialId !== undefined && previews.length ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {previews.map(({ id }, index) => (
                  <WeighingPhotoThumbnail key={id} orderId={orderId} materialId={materialId} photoId={id} title={`Ảnh cân ${index + 1} · ${name}`} compact readOnly={readOnly} />
                ))}
                {morePhotos > 0 && <WeighingPhotosDialog orderId={orderId} material={{ id: materialId, material_name: name, batch_number: batch }} morePhotos={morePhotos} readOnly={readOnly} />}
              </div>
            ) : "—"}
          </td>
          {(canUpdate || canDelete) && <td className={cellClass}>
            {materialId !== undefined && (editing ? (
              <form id={formId} onSubmit={save} className="flex flex-wrap items-center gap-1">
                <Button type="submit" disabled={pending} className={rowButton}>{pending ? "Đang lưu…" : "Lưu"}</Button>
                <Button type="button" disabled={pending} className={`${rowButton} ${secondary}`} onClick={() => setMode(null)}>Hủy</Button>
                {quantityRows === undefined && <p className="w-full text-xs text-gray-600">Sửa số lượng ở dòng đầu ô gộp.</p>}
              </form>
            ) : (
              <div className="flex flex-wrap items-center gap-1">
                {canUpdate && <Button type="button" className={`${rowButton} ${secondary}`} onClick={() => setMode("edit")} aria-label={`Sửa ${name}`}>
                  <Pencil aria-hidden="true" className="size-3.5" /> Sửa
                </Button>}
                {canDelete && <AlertDialog.Root open={mode === "delete"} onOpenChange={(open) => { if (!pending) setMode(open ? "delete" : null); }}>
                  <AlertDialog.Trigger asChild>
                    <Button type="button" aria-label={`Xóa ${name}`} className={`${rowButton} border border-red-200 bg-white text-red-700 hover:bg-red-50`}>
                      <Trash2 aria-hidden="true" className="size-3.5" /> Xóa
                    </Button>
                  </AlertDialog.Trigger>
                  <AlertDialog.Portal>
                    <AlertDialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
                    <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%_-_2rem)] max-w-md -translate-1/2 rounded-lg border border-gray-200 bg-white p-6 shadow-lg"
                      onEscapeKeyDown={(event) => { if (pending) event.preventDefault(); }}>
                      <AlertDialog.Title className="text-lg font-semibold">Xóa nguyên liệu</AlertDialog.Title>
                      <AlertDialog.Description className="mt-2 text-sm wrap-anywhere text-gray-600">
                        Xóa dòng {name}{batch ? ` (số lô ${batch})` : ""} và toàn bộ ảnh cân của dòng này khỏi phiếu cân?
                      </AlertDialog.Description>
                      <div className="mt-4 flex justify-end gap-2">
                        <AlertDialog.Cancel asChild><Button type="button" className={secondary} disabled={pending}>Hủy</Button></AlertDialog.Cancel>
                        <Button type="button" disabled={pending} className="bg-red-700 hover:bg-red-800" onClick={remove}>
                          {pending ? "Đang xóa…" : "Xóa nguyên liệu"}
                        </Button>
                      </div>
                    </AlertDialog.Content>
                  </AlertDialog.Portal>
                </AlertDialog.Root>}
              </div>
            ))}
          </td>}
        </>
      )}
    </tr>
  );
}
