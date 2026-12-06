import type { ProductionOrderImportPreview } from "@/lib/production-orders";
import { WeighingPhotosDialog } from "./weighing-photos-dialog";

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

type Material = ProductionOrderImportPreview["materials"][number] & { id?: number };

export function MaterialsTable({ materials, orderId, className = "" }: { materials: Material[]; orderId?: number; className?: string }) {
  const cellClass = "px-3 py-2 align-top";
  return (
    <div className={`mt-4 overflow-auto ${className}`}>
      <table aria-label="Nguyên liệu trong phiếu cân" className="w-full min-w-[720px] text-left text-sm">
        <thead className="sticky top-0 bg-gray-50">
          <tr>
            {["Tên nguyên liệu", "Số lô", "Số lượng định mức", "Số lượng thực xuất", "Đơn vị", "Hạn sử dụng", "Ghi chú"].map((label) => (
              <th key={label} scope="col" className={cellClass}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {materials.map((material, index) => (
            <tr key={material.id ?? index} className="border-b border-gray-200">
              <td className={`${cellClass} wrap-anywhere`}>
                {orderId !== undefined && material.id !== undefined
                  ? <WeighingPhotosDialog orderId={orderId} material={{ id: material.id, material_name: material.material_name, batch_number: material.batch_number }} />
                  : material.material_name}
              </td>
              <td className={`${cellClass} wrap-anywhere`}>{material.batch_number ?? "—"}</td>
              <td className={`${cellClass} text-right tabular-nums`}>{formatBatchSize(material.planned_quantity)}</td>
              <td className={`${cellClass} text-right tabular-nums`}>{material.actual_issued_quantity === null ? "—" : formatBatchSize(material.actual_issued_quantity)}</td>
              <td className={`${cellClass} wrap-anywhere`}>{material.unit}</td>
              <td className={`${cellClass} whitespace-nowrap`}><OrderDate value={material.expiry_date} /></td>
              <td className={`${cellClass} whitespace-pre-wrap wrap-anywhere`}>{material.notes ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
