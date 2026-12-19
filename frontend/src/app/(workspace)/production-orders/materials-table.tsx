import { MaterialRow, type Material } from "./material-row";

export { formatBatchSize, OrderDate } from "./material-format";

export function MaterialsTable({ materials, orderId, readOnly = false, canUpdate = false, canDelete = false, className = "" }: {
  materials: Material[];
  orderId?: number;
  readOnly?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
  className?: string;
}) {
  const saved = orderId !== undefined;
  const showActions = saved && (canUpdate || canDelete);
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
        className={`w-full border-separate border-spacing-0 border-t border-l border-gray-200 text-left text-sm ${showActions ? "min-w-[860px] table-fixed" : saved ? "min-w-[680px] table-fixed" : "min-w-[520px]"}`}>
        {saved && (
          <colgroup>
            <col className="w-44 sm:w-[24%]" />
            <col className="w-28 sm:w-[13%]" />
            <col />
            <col />
            <col className="w-36 sm:w-[16%]" />
            <col className="w-32 sm:w-[14%]" />
            {showActions && <col className="w-32 sm:w-[14%]" />}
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
            {showActions && <th scope="col" className={cellClass}>Hành động</th>}
          </tr>
        </thead>
        <tbody>
          {materials.map((material, index) => (
            <MaterialRow key={material.id ?? index} material={material} orderId={orderId} readOnly={readOnly} canUpdate={canUpdate} canDelete={canDelete} cellClass={cellClass} quantityRows={quantitySpans.get(index)} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
