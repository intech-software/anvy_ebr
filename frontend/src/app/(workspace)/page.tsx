import { ChevronLeft, ChevronRight, ClipboardCheck, Download, FileText, Gauge, LockKeyhole, X } from "lucide-react";
import Link from "next/link";
import { selectedFeatures } from "@/lib/item-features";
import { appearanceKinds } from "@/lib/appearance-checks";
import { equipmentNames } from "@/lib/equipment-parameters";
import { DetailLayout } from "@/components/detail-layout";
import { hygieneChecksPath, hygieneChecksSchema, hygieneIdSchema } from "@/lib/hygiene-checks";
import { equipmentIdSchema, equipmentParametersPath, equipmentParametersSchema } from "@/lib/equipment-parameters";
import { appearanceIcons, orderActionClass, orderActionLayout } from "./production-orders/order-action";
import { EquipmentParameterDetail, EquipmentParametersDialog, InlineEquipmentParameters } from "./production-orders/equipment-parameters";
import { appearanceChecksPath, appearanceChecksSchema, appearanceIdSchema } from "@/lib/appearance-checks";
import { AppearanceCheckDetail, AppearanceCheckDialog, InlineAppearanceChecks } from "./production-orders/appearance-checks";
import { mixingRecordId, mixingRecordSchema, mixingRecordsListSchema, mixingRecordsPath } from "@/lib/mixing-records";
import {
  fetchProductionOrders,
  materialPermissionsSchema,
  productionOrderListSchema,
  productionOrderMaterialsSchema,
  productionOrderSchema,
  productionOrdersHref,
  type ProductionOrder,
  type MaterialPermissions,
} from "@/lib/production-orders";
import { searchOrderProducts } from "./production-orders/actions";
import { MaterialDialog } from "./production-orders/material-dialog";
import { WeighingImportMenu } from "./production-orders/weighing-import-menu";
import { MixingRecordDetail, MixingRecordsPanel } from "./production-orders/mixing-records-panel";
import { HygieneCheckDetail, HygieneCheckDialog, InlineHygieneChecks } from "./production-orders/hygiene-checks";
import { formatBatchSize, MaterialsTable, OrderDate } from "./production-orders/materials-table";
import { menuKeyword } from "@/lib/menu-search";
import { CompleteOrderDialog, DeleteOrderDialog, OrderDialog } from "./production-orders/order-dialogs";
import { OrderImportDialog } from "./production-orders/order-import-dialog";
import { OrderHistory } from "./production-orders/order-history";

const groupDateFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "numeric",
  month: "numeric",
  year: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
});
const completionDateFormatter = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});
function ProductLink({ item }: { item: ProductionOrder["item"] }) {
  return (
    <>
      <Link href={`/items?item=${item.id}`} className="font-medium text-blue-700 hover:underline">
        {item.item_code}
      </Link>
    </>
  );
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[]; q?: string | string[]; order?: string | string[]; view?: string | string[]; hygieneCheck?: string | string[]; equipmentParameter?: string | string[]; appearanceCheck?: string | string[]; mixingRecord?: string | string[] }>;
}) {
  const { page: requestedPage, q, order: requestedOrder, view, hygieneCheck: requestedCheck, appearanceCheck: requestedAppearance, equipmentParameter: requestedEquipment, mixingRecord: requestedRecord } = await searchParams;
  const keyword = menuKeyword(q);
  const rawPage = typeof requestedPage === "string" ? Number(requestedPage) : 1;
  const page = Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= 42_949_672 ? rawPage : 1;
  const rawId = typeof requestedOrder === "string" ? Number(requestedOrder) : 0;
  const selectedId = Number.isInteger(rawId) && rawId > 0 && rawId <= 2_147_483_647 ? rawId : undefined;
  const creating = view === "new";
  const editing = view === "edit" && selectedId !== undefined;
  const viewingMaterials = view === "materials" && selectedId !== undefined;
  const recordId = selectedId !== undefined && (!view || view === "mixing") && typeof requestedRecord === "string"
    ? mixingRecordId.safeParse(Number(requestedRecord)).data : undefined;
  const viewingMixing = selectedId !== undefined && (view === "mixing" || recordId !== undefined);
  const hygieneCheckId = typeof requestedCheck === "string" ? hygieneIdSchema.safeParse(Number(requestedCheck)).data : undefined;
  const viewingHygieneCheck = hygieneCheckId !== undefined && selectedId !== undefined && !view;
  const appearanceCheckId = typeof requestedAppearance === "string" ? appearanceIdSchema.safeParse(Number(requestedAppearance)).data : undefined;
  const viewingAppearance = appearanceCheckId !== undefined && selectedId !== undefined && !view && !viewingHygieneCheck && !viewingMixing;
  const equipmentId = typeof requestedEquipment === "string" ? equipmentIdSchema.safeParse(Number(requestedEquipment)).data : undefined;
  const viewingEquipment = equipmentId !== undefined && selectedId !== undefined && !view && !viewingAppearance && !viewingHygieneCheck && !viewingMixing;
  const listQuery = new URLSearchParams({ page: String(page) });
  if (keyword) listQuery.set("q", keyword);
  const [response, detailResponse, products, materialsResponse, hygieneResponse, appearanceResponse, equipmentResponse, mixingResponse, materialAccessResponse] = await Promise.all([
    fetchProductionOrders(`?${listQuery}`),
    selectedId === undefined ? null : fetchProductionOrders(`/${selectedId}`),
    creating ? searchOrderProducts("", 1) : null,
    selectedId === undefined || viewingHygieneCheck || viewingMixing || viewingAppearance || viewingEquipment ? null : fetchProductionOrders(`/${selectedId}/materials`),
    selectedId === undefined || viewingMaterials || viewingMixing || viewingAppearance || viewingEquipment ? null : fetchProductionOrders(hygieneChecksPath(selectedId)),
    selectedId === undefined || viewingMaterials || viewingHygieneCheck || viewingMixing || viewingEquipment ? null : fetchProductionOrders(appearanceChecksPath(selectedId)),
    selectedId === undefined || viewingMaterials || viewingHygieneCheck || viewingMixing || viewingAppearance ? null : fetchProductionOrders(equipmentParametersPath(selectedId)),
    selectedId === undefined || viewingMaterials || viewingHygieneCheck || viewingAppearance || viewingEquipment ? null
      : fetchProductionOrders(recordId === undefined ? mixingRecordsPath(selectedId) : `${mixingRecordsPath(selectedId)}/${recordId}`),
    fetchProductionOrders("/material-permissions"),
  ]);
  if (response?.status === 403 && (await response.json().catch(() => null))?.code === "IP_ACCESS_DENIED") {
    return <p role="alert" className="p-5">IP hiện tại chưa được phép truy cập lệnh sản xuất. Vui lòng kết nối mạng được phép.</p>;
  }
  const result = productionOrderListSchema.safeParse(response?.ok ? await response.json().catch(() => null) : null);
  const data = result.data;
  const selected = productionOrderSchema.safeParse(detailResponse?.ok ? await detailResponse.json().catch(() => null) : null).data;
  const materials = productionOrderMaterialsSchema.safeParse(materialsResponse?.ok ? await materialsResponse.json().catch(() => null) : null).data;
  const materialAccess = materialPermissionsSchema.safeParse(materialAccessResponse?.ok ? await materialAccessResponse.json().catch(() => null) : null).data;
  const hygieneChecks = hygieneChecksSchema.safeParse(hygieneResponse?.ok ? await hygieneResponse.json().catch(() => null) : null).data;
  const appearanceChecks = appearanceChecksSchema.safeParse(appearanceResponse?.ok ? await appearanceResponse.json().catch(() => null) : null).data;
  const equipmentParameters = equipmentParametersSchema.safeParse(equipmentResponse?.ok ? await equipmentResponse.json().catch(() => null) : null).data;
  const mixingPayload: unknown = mixingResponse?.ok ? await mixingResponse.json().catch(() => null) : null;
  const mixingList = recordId === undefined ? mixingRecordsListSchema.safeParse(mixingPayload).data : undefined;
  const href = (targetPage: number, id?: number, view?: Parameters<typeof productionOrdersHref>[2]) =>
    productionOrdersHref(targetPage, id, view, undefined, keyword);
  const listHref = href(page);
  const detailHref = href(page, selectedId);
  const selectedCheck = viewingHygieneCheck ? hygieneChecks?.find(({ id }) => id === hygieneCheckId) : undefined;
  const selectedAppearance = viewingAppearance ? appearanceChecks?.find(({ id }) => id === appearanceCheckId) : undefined;

  const listHeader = (
    <header className="sticky top-0 z-10 bg-white px-2 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-2">
        <h1 id="production-orders-title" className="flex items-center gap-2 pl-1 text-sm font-semibold text-gray-900">
          <ChevronRight aria-hidden="true" size={16} />
          Danh sách lô
        </h1>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {materialAccess?.canCreate && <OrderImportDialog
            open={view === "import"}
            openHref={href(page, selectedId, "import")}
            closeHref={detailHref}
          />}
          <OrderDialog
            listPage={page}
            initialProducts={products}
            open={creating}
            openHref={href(page, selectedId, "new")}
            closeHref={detailHref}
          />
        </div>
      </div>
    </header>
  );
  const pagination = data && (page > 1 || data.hasMore) && (
    <nav aria-label="Phân trang lệnh sản xuất" className="flex flex-wrap items-center justify-end gap-2 px-3 py-3 text-sm">
      {page > 1 && <Link aria-label="Trang trước" title="Trang trước" className="grid size-8 place-items-center rounded-md border border-gray-200 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-600" href={href(page - 1, selectedId)}><ChevronLeft aria-hidden="true" size={16} /></Link>}
      <span className="px-1 text-gray-600">Trang {page}</span>
      {data.hasMore && <Link aria-label="Trang sau" title="Trang sau" className="grid size-8 place-items-center rounded-md border border-gray-200 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-600" href={href(page + 1, selectedId)}><ChevronRight aria-hidden="true" size={16} /></Link>}
    </nav>
  );

  const listing = (
    <>
      {listHeader}
      {data?.orders.length ? (
        <GroupedOrderList orders={data.orders} href={href} page={page} selectedId={selectedId} />
      ) : (
        <p className="p-4 text-center text-sm text-gray-600">
          {data ? (keyword ? "Không tìm thấy lệnh sản xuất phù hợp." : "Chưa có lệnh sản xuất trên trang này.") : <span role="alert">Không thể tải danh sách lệnh sản xuất.</span>}
        </p>
      )}
      {pagination}
    </>
  );
  if (selectedId === undefined) {
    return (
      <section aria-labelledby="production-orders-title" className="m-2 h-[calc(100%_-_1rem)] overflow-auto rounded-lg bg-white shadow-md">
        {listing}
      </section>
    );
  }

  return (
    <section className="m-2 h-[calc(100%_-_1rem)] overflow-hidden rounded-lg bg-white shadow-md">
      <DetailLayout list={<div className="h-full overflow-auto">{listing}</div>}>
        <section aria-label="Chi tiết lệnh sản xuất" className="h-full min-w-0 overflow-auto p-4">
          {selected && !selected.completed_at && selected.features?.some(f => f.key === "complete" && f.enabled) && (viewingMaterials || viewingHygieneCheck || viewingMixing) && (
            <div className="sticky top-0 z-10 -mx-4 -mt-4 mb-3 flex justify-end border-b border-gray-200 bg-white px-4 py-2">
              <CompleteOrderDialog key={selected.id} orderId={selected.id} batchNumber={selected.batch_number} />
            </div>
          )}
          {selected && viewingMaterials ? (
            <OrderMaterials key={selected.id} order={selected} materials={materials} access={materialAccess} closeHref={detailHref} />
          ) : selected && viewingHygieneCheck ? (
            <HygieneCheckDetail key={hygieneCheckId} orderId={selected.id} check={selectedCheck} closeHref={detailHref} readOnly={selected.completed_at !== null} />
          ) : selected && viewingAppearance ? (
            <AppearanceCheckDetail key={appearanceCheckId} orderId={selected.id} orderCode={selected.order_code} check={selectedAppearance} closeHref={detailHref} readOnly={selected.completed_at !== null} />
          ) : selected && viewingEquipment ? (
            <EquipmentParameterDetail
              orderId={selected.id}
              orderCode={selected.order_code}
              batchNumber={selected.batch_number}
              record={equipmentParameters?.find(record => record.id === equipmentId)}
              closeHref={detailHref}
            />
          ) : selected && viewingMixing ? (
            recordId === undefined ? <MixingRecordsPanel order={selected} list={mixingList} page={page} keyword={keyword} closeHref={detailHref} />
              : <MixingRecordDetail order={selected} record={mixingRecordSchema.safeParse(mixingPayload).data}
                  backHref={view === "mixing" ? href(page, selected.id, "mixing") : detailHref} fromOrder={!view} />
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
                      <OrderHistory key={`history-${selected.id}`} order={selected} />
                      {!selected.completed_at && (
                        <>
                          <OrderDialog
                            key={selected.id}
                            order={selected}
                            listPage={page}
                            initialProducts={products}
                            open={editing}
                            openHref={href(page, selected.id, "edit")}
                            closeHref={detailHref}
                          />
                          <DeleteOrderDialog key={`delete-${selected.id}`} order={selected} listPage={page} />
                        </>
                      )}
                    </>
                  )}
                  <Link href={listHref} aria-label="Đóng chi tiết" title="Đóng chi tiết" className="grid size-9 place-items-center rounded-md hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600">
                    <X aria-hidden="true" size={20} />
                  </Link>
                </div>
              </header>
              {selected ? (
                <>
                  <OrderDetail order={selected} materialsHref={href(page, selected.id, "materials")} mixingHref={href(page, selected.id, "mixing")} />
                  {selectedFeatures(selected.features ?? [], "section").map(({ key }) => {
                    if (key === "materials") return <OrderMaterials key={selected.id} order={selected} materials={materials} access={materialAccess} />;
                    if (key === "mixingRecords") return <MixingRecordsPanel key={key} order={selected} list={mixingList} page={page} keyword={keyword} />;
                    if (key === "hygieneChecks") return <InlineHygieneChecks key={key} orderId={selected.id} checks={hygieneChecks} orderHref={detailHref} />;
                    if (key === "appearanceChecks" || key === "dateChecks") {
                      const datePrint = key === "dateChecks";
                      return <InlineAppearanceChecks key={key} datePrint={datePrint} checks={appearanceChecks?.filter(c => (c.kind === "DATE_PRINT") === datePrint)} orderHref={detailHref} />;
                    }
                    if (key === "equipmentParameters") return <InlineEquipmentParameters key={key} orderId={selected.id} records={equipmentParameters} orderHref={detailHref} />;
                    return null;
                  })}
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
  orders, href, page, selectedId,
}: {
  orders: ProductionOrder[];
  href: (page: number, id?: number, view?: Parameters<typeof productionOrdersHref>[2]) => string;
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
          <h2 className="border-b border-gray-200 bg-gray-50 px-3 py-2 text-sm font-semibold text-gray-900">
            {date}
          </h2>
          <ul className="divide-y divide-gray-200 border-b border-gray-200">
            {group.map((order) => (
              <li key={order.id} className={`flex items-center pr-2 transition-colors ${order.id === selectedId ? "bg-blue-50 focus-within:bg-blue-100/60 hover:bg-blue-100/60" : "focus-within:bg-gray-50 hover:bg-gray-50"}`}>
                <Link
                  href={href(page, order.id)}
                  scroll={false}
                  aria-current={order.id === selectedId ? "true" : undefined}
                  className="flex min-h-[100px] min-w-0 flex-1 items-center gap-3 px-3 py-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 sm:gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-bold wrap-anywhere text-gray-900" title={order.item.item_name}>{order.item.item_name}</p>
                    <p className="mt-1 truncate text-sm text-gray-600" title={order.batch_number}>
                      {order.batch_number}
                    </p>
                    {order.order_code && <p className="mt-0.5 truncate text-xs text-gray-500" title={`Mã lệnh ${order.order_code}`}>{order.order_code}</p>}
                  </div>
                </Link>
                <div className="mr-1 flex max-w-32 shrink-0 flex-col items-end gap-1 text-right sm:max-w-40">
                  <p className="text-sm tabular-nums wrap-anywhere text-gray-700">{formatBatchSize(order.batch_size)} {order.unit}</p>
                  {order.completed_at && <p className="text-xs font-medium text-emerald-700">Đã kết thúc sản xuất</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function OrderDetail({ order, materialsHref, mixingHref }: { order: ProductionOrder; materialsHref: string; mixingHref: string }) {
  const fields = [
    ["Mã sản phẩm", <ProductLink key="product" item={order.item} />],
    ["Mã lệnh", order.order_code ?? "—"],
    ["Số lô", order.batch_number],
    ["Cỡ lô", formatBatchSize(order.batch_size)],
    ["Đơn vị tính", order.unit],
    ["Ngày sản xuất", <OrderDate key="production-date" value={order.production_date} />],
    ["Kết thúc sản xuất", order.completed_at
      ? <time key="completion-date" dateTime={order.completed_at}>{completionDateFormatter.format(new Date(order.completed_at))}</time>
      : "—"],
    ["Hạn sử dụng", <OrderDate key="expiry-date" value={order.expiry_date} />],
    ["Người tạo", order.creator_name],
  ] as const;
  return (
    <article className="@container mx-auto mt-4 w-full max-w-4xl rounded-md border border-gray-200 bg-white p-4 shadow-md">
      <h2 className="border-b border-gray-300 pb-3 text-center text-xl leading-tight font-bold wrap-anywhere text-blue-600 sm:text-2xl">
        {order.item.item_name} - {order.batch_number}
      </h2>
      <div role="group" aria-label="Thao tác lệnh sản xuất" className="grid grid-cols-3 items-start gap-x-1 gap-y-2 py-3 @min-[18rem]:grid-cols-4 @min-[38rem]:grid-cols-6 @min-[38rem]:gap-2">
        {selectedFeatures(order.features ?? [], "action").map(({ key, label, section }) => {
          if (key === "weigh") return (
            <Link key={key} href={materialsHref} title={order.completed_at ? "Xem phiếu cân" : undefined} className={orderActionClass}>
              <span className="grid size-10 place-items-center rounded-full bg-blue-500 text-white">
                <FileText aria-hidden="true" className="size-5" />
              </span>
              {label}
            </Link>
          );
          if (key === "mixing") return (
            <Link key={key} href={mixingHref} className={orderActionClass}>
              <span className="grid size-10 place-items-center rounded-full bg-blue-500 text-white"><FileText aria-hidden="true" className="size-5" /></span>
              {label}
            </Link>
          );
          if (key === "download") return (
            <a key={key} href={`/api/production-orders/${order.id}/weighing-report`} download title="Xuất PDF ảnh của các mục được bật trong lệnh sản xuất" className={orderActionClass}>
              <span className="grid size-10 place-items-center rounded-full bg-blue-500 text-white"><Download aria-hidden="true" className="size-5" /></span>
              {label}
            </a>
          );
          if (order.completed_at) {
            const Icon = key === "complete" ? LockKeyhole
              : key === "hygiene" ? ClipboardCheck
              : section === "equipmentParameters" ? Gauge
              : Object.hasOwn(appearanceIcons, key) ? appearanceIcons[key as keyof typeof appearanceIcons]
              : FileText;
            return (
              <button key={key} type="button" disabled title="Lệnh đã kết thúc sản xuất"
                className={`${orderActionLayout} cursor-not-allowed opacity-60 ${key === "complete" ? "text-red-700" : "text-gray-700"}`}>
                <span className={`grid size-10 place-items-center rounded-full text-white ${key === "complete" ? "bg-red-700" : "bg-blue-500"}`}>
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                {label}
              </button>
            );
          }
          if (key === "complete") return <CompleteOrderDialog key={`complete-${order.id}`} orderId={order.id} batchNumber={order.batch_number} toolbar />;
          if (key === "hygiene") return <HygieneCheckDialog key={key} orderId={order.id} />;
          if (Object.hasOwn(equipmentNames, key)) return <EquipmentParametersDialog key={`${key}-${order.id}`} orderId={order.id} equipmentType={key as keyof typeof equipmentNames} />;
          if (Object.hasOwn(appearanceKinds, key)) return <AppearanceCheckDialog key={key} orderId={order.id} kind={key as keyof typeof appearanceKinds} />;
          return null;
        })}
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

function OrderMaterials({ order, materials, access, closeHref }: {
  order: ProductionOrder;
  materials: ReturnType<typeof productionOrderMaterialsSchema.parse> | undefined;
  access?: MaterialPermissions;
  closeHref?: string;
}) {
  const readOnly = order.completed_at !== null;
  return (
    <article aria-labelledby="weighing-sheet-title" className={`mx-auto w-full min-w-0 max-w-4xl rounded-md border border-gray-200 bg-white p-3 shadow-md sm:p-4 ${closeHref ? "" : "mt-4"}`}>
      <header className={`flex flex-wrap items-center justify-between gap-2 ${closeHref ? "border-b border-gray-200 pb-3" : ""}`}>
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <h2 id="weighing-sheet-title" className="text-sm font-semibold">Phiếu cân</h2>
            {materials && (
              <span className="rounded-full bg-gray-200 px-3 py-1 text-sm font-semibold text-gray-700" aria-label={`${materials.length} dòng nguyên liệu`}>
                {materials.length}
              </span>
            )}
          </div>
          {closeHref && <p className="mt-1 text-sm wrap-anywhere text-gray-600">Lệnh sản xuất {order.order_code ?? `#${order.id}`}</p>}
        </div>
        <div className="flex items-center gap-2">
          {closeHref && !readOnly && access?.canCreate && <MaterialDialog orderId={order.id} />}
          {!readOnly && <WeighingImportMenu key={order.id} orderId={order.id} canImport={access?.canCreate ?? false} />}
          {closeHref && (
            <Link href={closeHref} aria-label="Đóng phiếu cân" title="Đóng phiếu cân" className="grid size-8 place-items-center rounded-md hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600">
              <X aria-hidden="true" size={16} />
            </Link>
          )}
        </div>
      </header>
      {!materials?.length ? (
        <p role={materials ? undefined : "alert"} className="mt-4 rounded-sm border border-dashed border-gray-200 px-4 py-6 text-center text-sm text-gray-600">
          {materials ? "Chưa có nguyên liệu trong phiếu cân." : "Không thể tải nguyên liệu trong phiếu cân."}
        </p>
      ) : (
        <MaterialsTable materials={materials} orderId={order.id} readOnly={readOnly} canUpdate={!readOnly && access?.canUpdate} canDelete={!readOnly && access?.canDelete} />
      )}
    </article>
  );
}
