import type { ProductionOrderImportPreview, ProductionOrderMaterial } from "@/lib/production-orders";
import { WeighingPhotosDialog, WeighingPhotoThumbnail } from "./weighing-photos-dialog";

const numberFormatter = new Intl.NumberFormat("vi-VN");

export function formatBatchSize(value: string) {
  const [integer, fraction] = value.split(".");
  const whole = numberFormatter.format(BigInt(integer));
  if (!fraction) return whole;
  return `${integer === "-0" ? "-" : ""}${whole},${fraction}`;
}

export function OrderDate({ value }: { value: string | null }) {
  if (!value) return "—";
  const [year, month, day] = value.split("-");
  return <time dateTime={value}>{day}/{month}/{year}</time>;
}

type Material = ProductionOrderImportPreview["materials"][number] & Partial<Pick<ProductionOrderMaterial, "id" | "photo_count" | "photo_previews">>;

export function MaterialsTable({ materials, orderId, className = "" }: { materials: Material[]; orderId?: number; className?: string }) {
  const saved = orderId !== undefined;
  const cellClass = `border-r border-b border-gray-200 ${saved ? "p-2" : "px-3 py-2"}`;
  const quantitySpans = new Map<number, number>();
  for (let index = 0; index < materials.length;) {
    const rows = Math.min(materials[index].actual_export_rows, materials.length - index);
    quantitySpans.set(index, rows);
    index += rows;
  }
  return (
    <div role={saved ? "region" : undefined} aria-label={saved ? "Bảng phiếu cân" : undefined}
      tabIndex={saved ? 0 : undefined}
      className={`mt-4 min-w-0 overflow-auto overscroll-x-contain focus-visible:outline-2 focus-visible:outline-blue-600 ${className}`}>
      <table aria-label="Nguyên liệu trong phiếu cân"
        className={`w-full border-separate border-spacing-0 border-t border-l border-gray-200 text-left text-sm ${saved ? "min-w-[680px] table-fixed" : "min-w-[520px]"}`}>
        {saved && (
          <colgroup>
            <col className="w-44 sm:w-[31%]" />
            <col className="w-28 sm:w-[14%]" />
            <col />
            <col />
            <col className="w-24 sm:w-[13%]" />
            <col className="w-32 sm:w-[16%]" />
          </colgroup>
        )}
        <thead className={saved ? undefined : "sticky top-0 bg-gray-50"}>
          <tr className={saved ? "[&_th]:h-10 [&_th]:font-medium" : undefined}>
            <th scope="col" className={cellClass}>Tên nguyên liệu</th>
            <th scope="col" className={cellClass}>Số lô</th>
            <th scope="col" className={`${cellClass} text-center`}>Số lượng thực xuất</th>
            <th scope="col" className={`${cellClass} whitespace-nowrap`}>Đơn vị tính</th>
            <th scope="col" className={cellClass}>Hạn sử dụng</th>
            {saved && <th scope="col" className={cellClass}>Ảnh đã chụp</th>}
          </tr>
        </thead>
        <tbody>
          {materials.map(({ id: materialId, ...material }, index) => {
            const quantityRows = quantitySpans.get(index);
            return (
              <tr key={materialId ?? index} className={saved ? "hover:bg-gray-50 focus-within:bg-gray-50" : undefined}>
                <td className={`${cellClass} wrap-anywhere`}>
                  {orderId !== undefined && materialId !== undefined
                    ? <WeighingPhotosDialog orderId={orderId} material={{ id: materialId, material_name: material.material_name, batch_number: material.batch_number }} />
                    : material.material_name}
                </td>
                <td className={`${cellClass} wrap-anywhere`}>{material.batch_number ?? "—"}</td>
                {quantityRows !== undefined && (
                  <td rowSpan={quantityRows} className={`${cellClass} text-center align-middle ${saved ? "wrap-anywhere tabular-nums" : "whitespace-nowrap"}`}>
                    {material.actual_export_quantity === null ? "—" : formatBatchSize(material.actual_export_quantity)}
                  </td>
                )}
                <td className={`${cellClass} wrap-anywhere`}>{material.unit ?? "—"}</td>
                <td className={`${cellClass} whitespace-nowrap`}><OrderDate value={material.expiry_date} /></td>
                {saved && (
                  <td className={cellClass}>
                    {materialId !== undefined && material.photo_previews?.length ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {material.photo_previews.map(({ id }, photoIndex) => (
                          <WeighingPhotoThumbnail key={id} orderId={orderId} materialId={materialId} photoId={id} title={`Ảnh cân ${photoIndex + 1} · ${material.material_name}`} compact />
                        ))}
                        {(material.photo_count ?? 0) > material.photo_previews.length && (
                          <WeighingPhotosDialog orderId={orderId} material={{ id: materialId, material_name: material.material_name, batch_number: material.batch_number }} morePhotos={(material.photo_count ?? 0) - material.photo_previews.length} />
                        )}
                      </div>
                    ) : "—"}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
