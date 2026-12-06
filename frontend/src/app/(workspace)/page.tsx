import { ChevronRight, FileText, Upload, X } from "lucide-react";
import Link from "next/link";
import { DetailLayout } from "@/components/detail-layout";
import { Button } from "@/components/ui/button";
import {
  fetchProductionOrders,
  productionOrderListSchema,
  productionOrderMaterialsSchema,
  productionOrderSchema,
  productionOrdersHref,
  type ProductionOrder,
} from "@/lib/production-orders";
import { searchOrderProducts } from "./production-orders/actions";
import { MaterialDialog } from "./production-orders/material-dialog";
import { DeleteOrderDialog, OrderDialog } from "./production-orders/order-dialogs";

const groupDateFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "numeric",
  month: "numeric",
  year: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
});
const numberFormatter = new Intl.NumberFormat("vi-VN");

function formatBatchSize(value: string) {
  const [integer, fraction] = value.split(".");
  const whole = numberFormatter.format(BigInt(integer));
  if (!fraction) return whole;
  return `${integer === "-0" ? "-" : ""}${whole},${fraction}`;
}

function OrderDate({ value }: { value: string | null }) {
  if (!value) return "—";
  const [year, month, day] = value.split("-");
  return <time dateTime={value}>{day}/{month}/{year}</time>;
}

function ProductLink({ item }: { item: ProductionOrder["item"] }) {
  return (
    <>
      <Link href={`/items?item=${item.id}`} className="font-medium text-blue-700 hover:underline">
        {item.item_code}
      </Link>
      {item.item_type && <span className="ml-1">({item.item_type})</span>}
    </>
  );
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[]; order?: string | string[]; view?: string | string[] }>;
}) {
  const { page: requestedPage, order: requestedOrder, view } = await searchParams;
  const rawPage = typeof requestedPage === "string" ? Number(requestedPage) : 1;
  const page = Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= 42_949_672 ? rawPage : 1;
  const rawId = typeof requestedOrder === "string" ? Number(requestedOrder) : 0;
  const selectedId = Number.isInteger(rawId) && rawId > 0 && rawId <= 2_147_483_647 ? rawId : undefined;
  const creating = view === "new";
  const editing = view === "edit" && selectedId !== undefined;
  const viewingMaterials = view === "materials" && selectedId !== undefined;
  const [response, detailResponse, products, materialsResponse] = await Promise.all([
    fetchProductionOrders(`?page=${page}`),
    selectedId === undefined ? null : fetchProductionOrders(`/${selectedId}`),
    creating || editing ? searchOrderProducts("", 1) : null,
    selectedId === undefined ? null : fetchProductionOrders(`/${selectedId}/materials`),
  ]);
  const result = productionOrderListSchema.safeParse(response?.ok ? await response.json().catch(() => null) : null);
  const data = result.data;
  const selected = productionOrderSchema.safeParse(detailResponse?.ok ? await detailResponse.json().catch(() => null) : null).data;
  const materials = productionOrderMaterialsSchema.safeParse(materialsResponse?.ok ? await materialsResponse.json().catch(() => null) : null).data;
  const listHref = productionOrdersHref(page);
  const detailHref = productionOrdersHref(page, selectedId);

  const listHeader = (
    <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 bg-white px-3 py-2">
      <h1 id="production-orders-title" className="flex items-center gap-2 text-base font-medium">
        <ChevronRight aria-hidden="true" size={16} />
        Lệnh sản xuất
      </h1>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          aria-label="Tải lên"
          disabled
          className="size-8 border border-gray-200 bg-white p-0 text-slate-900 shadow-xs hover:bg-white has-[>svg]:px-0"
        >
          <Upload aria-hidden="true" className="size-3.5" />
        </Button>
        <OrderDialog
          listPage={page}
          initialProducts={products}
          open={creating}
          openHref={productionOrdersHref(page, selectedId, "new")}
          closeHref={detailHref}
        />
      </div>
    </header>
  );
  const pagination = data && (page > 1 || data.hasMore) && (
    <nav aria-label="Phân trang lệnh sản xuất" className="flex flex-wrap items-center justify-end gap-3 border-t border-gray-200 px-3 py-3 text-sm">
      {page > 1 && <Link className="text-blue-700 hover:underline" href={productionOrdersHref(page - 1, selectedId)}>Trang trước</Link>}
      <span>Trang {page}</span>
      {data.hasMore && <Link className="text-blue-700 hover:underline" href={productionOrdersHref(page + 1, selectedId)}>Trang sau</Link>}
    </nav>
  );

  const listing = (
    <>
      {listHeader}
      {data?.orders.length ? (
        <GroupedOrderList orders={data.orders} page={page} selectedId={selectedId} />
      ) : (
        <p className="p-4 text-center text-sm text-gray-600">
          {data ? "Chưa có lệnh sản xuất trên trang này." : <span role="alert">Không thể tải danh sách lệnh sản xuất.</span>}
        </p>
      )}
      {pagination}
    </>
  );
  if (selectedId === undefined) {
    return (
      <section aria-labelledby="production-orders-title" className="m-2 min-h-[calc(100%_-_1rem)] rounded-lg bg-white shadow-sm">
        {listing}
      </section>
    );
  }

  return (
    <section className="m-2 h-[calc(100%_-_1rem)] overflow-hidden rounded-lg bg-white shadow-md">
      <DetailLayout list={<div className="h-full overflow-auto">{listing}</div>}>
        <section aria-label="Chi tiết lệnh sản xuất" className="h-full min-w-0 overflow-auto p-4">
          {selected && viewingMaterials ? (
            <OrderMaterials key={selected.id} order={selected} materials={materials} closeHref={detailHref} />
          ) : (
            <>
              <header className="flex items-center justify-between gap-2 border-b border-gray-200 pb-2">
                <nav aria-label="Đường dẫn chi tiết lệnh sản xuất" className="flex min-w-0 items-center gap-2 text-sm">
                  <Link href={listHref} className="min-w-0 truncate rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-blue-600">
                    Danh sách lô
                  </Link>
                  <ChevronRight aria-hidden="true" size={16} className="shrink-0 text-gray-500" />
                  <span aria-current="page" className="min-w-0 truncate text-gray-600" title={selected?.batch_number}>
                    {selected?.batch_number ?? "Chi tiết"}
                  </span>
                </nav>
                <div className="flex shrink-0 items-center gap-2">
                  {selected && (
                    <>
                      <OrderDialog
                        key={selected.id}
                        order={selected}
                        listPage={page}
                        initialProducts={products}
                        open={editing}
                        openHref={productionOrdersHref(page, selected.id, "edit")}
                        closeHref={detailHref}
                      />
                      <DeleteOrderDialog key={`delete-${selected.id}`} order={selected} listPage={page} />
                    </>
                  )}
                  <Link href={listHref} aria-label="Đóng chi tiết" title="Đóng chi tiết" className="grid size-9 place-items-center rounded-md hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600">
                    <X aria-hidden="true" size={20} />
                  </Link>
                </div>
              </header>
              {selected ? (
                <>
                  <OrderDetail order={selected} materialsHref={productionOrdersHref(page, selected.id, "materials")} />
                  <OrderMaterials key={selected.id} order={selected} materials={materials} />
                </>
              ) : (
                <p role="alert" className="mt-4 rounded-md border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700">
                  {detailResponse?.status === 404 ? "Lệnh sản xuất này không còn tồn tại." : "Không thể tải chi tiết lệnh sản xuất."}
                </p>
              )}
            </>
          )}
        </section>
      </DetailLayout>
    </section>
  );
}

function GroupedOrderList({
  orders, page, selectedId,
}: {
  orders: ProductionOrder[];
  page: number;
  selectedId?: number;
}) {
  const groups = new Map<string, ProductionOrder[]>();
  for (const order of orders) {
    const date = groupDateFormatter.format(new Date(order.created_at));
    const group = groups.get(date);
    if (group) group.push(order);
    else groups.set(date, [order]);
  }

  return (
    <div className="space-y-2 px-2 py-2">
      {Array.from(groups, ([date, group]) => (
        <section key={date} aria-label={`Lô tạo ngày ${date}`}>
          <h2 className="rounded-sm border-l-2 border-blue-400 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
            {date}
          </h2>
          <ul className="divide-y divide-gray-200 border-b border-gray-200">
            {group.map((order) => (
              <li key={order.id}>
                <Link
                  href={productionOrdersHref(page, order.id)}
                  scroll={false}
                  aria-current={order.id === selectedId ? "true" : undefined}
                  className={`group flex min-h-24 items-center gap-3 px-3 py-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 sm:gap-4 ${order.id === selectedId ? "bg-blue-50 hover:bg-blue-100/60" : "hover:bg-slate-50"}`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold wrap-anywhere text-gray-900">{order.item.item_name}</p>
                    <p className="mt-1 text-sm wrap-anywhere text-gray-600">
                      Số lô {order.batch_number}{order.order_code && ` · Mã lệnh ${order.order_code}`}
                    </p>
                  </div>
                  <div className="max-w-28 shrink-0 text-right sm:max-w-40">
                    <p className="text-sm tabular-nums wrap-anywhere text-slate-900">{formatBatchSize(order.batch_size)} {order.unit}</p>
                    {order.item.item_type && (
                      <span className="mt-1 inline-block rounded bg-blue-50 px-1.5 py-0.5 text-xs font-medium text-blue-800">
                        {order.item.item_type}
                      </span>
                    )}
                  </div>
                  <ChevronRight aria-hidden="true" size={16} className="shrink-0 text-slate-400 group-hover:text-blue-600" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function OrderDetail({ order, materialsHref }: { order: ProductionOrder; materialsHref: string }) {
  const fields = [
    ["Mã sản phẩm", <ProductLink key="product" item={order.item} />],
    ["Mã lệnh", order.order_code ?? "—"],
    ["Số lô", order.batch_number],
    ["Cỡ lô", formatBatchSize(order.batch_size)],
    ["Đơn vị tính", order.unit],
    ["Ngày sản xuất", <OrderDate key="production-date" value={order.production_date} />],
    ["Hạn sử dụng", <OrderDate key="expiry-date" value={order.expiry_date} />],
    ["Người tạo", order.creator_name],
  ] as const;
  return (
    <article className="mx-auto mt-4 w-full max-w-4xl rounded-md border border-gray-200 bg-white p-4 shadow-md">
      <h2 className="border-b border-gray-300 pb-3 text-center text-xl leading-tight font-bold wrap-anywhere text-blue-600 sm:text-2xl">
        {order.item.item_name} - {order.batch_number}
      </h2>
      <div className="flex flex-wrap items-start gap-2 py-3">
        <Link href={materialsHref} className="inline-flex flex-col items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-gray-700 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-600">
          <span className="grid size-10 place-items-center rounded-full bg-blue-500 text-white">
            <FileText aria-hidden="true" className="size-5" />
          </span>
          Chụp ảnh cân
        </Link>
      </div>
      <dl className="space-y-4 py-4 text-sm">
        {fields.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-3 md:grid-cols-[minmax(0,13.75rem)_minmax(0,1fr)]">
            <dt className="font-semibold wrap-anywhere text-gray-600">{label}</dt>
            <dd className="whitespace-pre-line wrap-anywhere text-gray-800">{value}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

function OrderMaterials({ order, materials, closeHref }: {
  order: ProductionOrder;
  materials: ReturnType<typeof productionOrderMaterialsSchema.parse> | undefined;
  closeHref?: string;
}) {
  const cellClass = "px-3 py-2 align-top";
  return (
    <article aria-labelledby="weighing-sheet-title" className={`mx-auto w-full max-w-4xl rounded-md border border-gray-200 bg-white p-4 shadow-md ${closeHref ? "" : "mt-4"}`}>
      <header className={`flex flex-wrap justify-between gap-2 ${closeHref ? "items-start border-b border-gray-200 pb-4" : "items-center"}`}>
        {closeHref ? (
          <div className="min-w-0">
            <h2 id="weighing-sheet-title" className="text-2xl font-bold text-blue-600 sm:text-3xl">Phiếu cân</h2>
            <p className="mt-1 text-sm wrap-anywhere text-gray-600">Lệnh sản xuất {order.order_code ?? `#${order.id}`}</p>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <h2 id="weighing-sheet-title" className="text-sm font-semibold">Phiếu cân</h2>
            {materials && (
              <span className="rounded-full bg-gray-200 px-3 py-1 text-sm font-semibold text-gray-700" aria-label={`${materials.length} dòng nguyên liệu`}>
                {materials.length}
              </span>
            )}
          </div>
        )}
        {closeHref && (
          <div className="flex items-center gap-2">
            <MaterialDialog orderId={order.id} />
            <Link href={closeHref} aria-label="Đóng phiếu cân" title="Đóng phiếu cân" className="grid size-8 place-items-center rounded-md hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600">
              <X aria-hidden="true" size={16} />
            </Link>
          </div>
        )}
      </header>
      {!materials?.length ? (
        <p role={materials ? undefined : "alert"} className="mt-4 rounded-sm border border-dashed border-gray-200 px-4 py-6 text-center text-sm text-gray-600">
          {materials ? "Chưa có nguyên liệu trong phiếu cân." : "Không thể tải nguyên liệu trong phiếu cân."}
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table aria-label="Nguyên liệu trong phiếu cân" className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-gray-50">
              <tr>
                {["Tên nguyên liệu", "Số lô", "Số lượng định mức", "Số lượng thực xuất", "Đơn vị", "Hạn sử dụng", "Ghi chú"].map((label) => (
                  <th key={label} scope="col" className={cellClass}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {materials.map((material) => (
                <tr key={material.id} className="border-b border-gray-200">
                  <td className={`${cellClass} wrap-anywhere`}>{material.material_name}</td>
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
      )}
    </article>
  );
}
