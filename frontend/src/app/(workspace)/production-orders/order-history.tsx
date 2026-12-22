"use client";

import { History, Loader2, RefreshCw, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { SWRConfig } from "swr";
import useSWRInfinite from "swr/infinite";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { appearanceKinds, type AppearanceKind, appearanceStatuses, appearanceUnitKeys } from "@/lib/appearance-checks";
import { equipmentNames } from "@/lib/equipment-parameters";
import { hygieneStatuses, hygieneTypes } from "@/lib/hygiene-checks";
import type { ProductionOrder } from "@/lib/production-orders";

const actions = { CREATE: "Đã tạo", UPDATE: "Đã chỉnh sửa", DELETE: "Đã xóa" } as const;
const entities = {
  production_orders: "Lệnh sản xuất",
  production_order_materials: "Phiếu cân",
  production_order_mixing_records: "Phiếu pha chế",
  production_order_hygiene_checks: "Kiểm tra vệ sinh",
  production_order_equipment_parameters: "Thông số thiết bị",
  production_order_appearance_checks: "Kiểm tra hình thức",
} as const;
const fieldsByEntity = {
  production_orders: {
    item_id: "Mã sản phẩm", order_code: "Mã lệnh", batch_number: "Số lô", batch_size: "Cỡ lô",
    unit: "Đơn vị tính", production_date: "Ngày sản xuất", expiry_date: "Hạn sử dụng", completed_at: "Kết thúc sản xuất",
  },
  production_order_materials: {
    material_name: "Tên nguyên liệu", batch_number: "Số lô", actual_export_quantity: "Số lượng thực xuất",
    unit: "Đơn vị tính", expiry_date: "Hạn sử dụng", material_count: "Số dòng nguyên liệu", photo_count: "Số ảnh",
  },
  production_order_mixing_records: {
    template_version: "Phiên bản biểu mẫu", description: "Mô tả", completed_by_name: "Người ký",
    completed_at: "Thời điểm hoàn thành", photo_count: "Số ảnh",
  },
  production_order_equipment_parameters: { equipment_type: "Thiết bị", parameters: "Thông số thiết bị", photo_count: "Số ảnh" },
  production_order_appearance_checks: {
    kind: "Loại", requirement: "Yêu cầu", status: "Kết quả chung", photo_count: "Số ảnh",
    ...Object.fromEntries(appearanceUnitKeys.map((key, index) => [key, `Viên ${index + 1}`])),
  },
  production_order_hygiene_checks: {
    object_name: "Tên đối tượng", cleaning_type: "Loại vệ sinh", status: "Trạng thái vệ sinh", photo_count: "Số ảnh",
  },
};
const values = z.record(z.string(), z.unknown()).nullable();
const historySchema = z.object({
  data: z.array(z.object({
    id: z.string(),
    actor_id: z.number(),
    actor_name: z.string().nullable(),
    entity_type: z.preprocess(value => value === "production_order_tablet_checks" ? "production_order_appearance_checks" : value, z.enum(Object.keys(entities) as (keyof typeof entities)[])),
    entity_id: z.string(),
    entity_name: z.string().nullable(),
    action: z.enum(Object.keys(actions) as (keyof typeof actions)[]),
    old_values: values,
    new_values: values,
    created_at: z.iso.datetime(),
    reason: z.string().nullable(),
  })),
  meta: z.object({ page: z.number(), total_pages: z.number() }),
  scope: z.enum(["all", "self"]),
});
type HistoryPage = z.infer<typeof historySchema>;
type Entry = HistoryPage["data"][number];
type Scope = "order" | "lot";
const dateTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });
const outline = "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50";

function formatValue(value: unknown, field: string, item: ProductionOrder["item"]) {
  if (value === undefined) return "Không ghi nhận";
  if (value === null || value === "") return "—";
  if (field === "item_id") return value === item.id ? item.item_code : `#${value}`;
  if (typeof value === "string") {
    if (field === "equipment_type" && Object.hasOwn(equipmentNames, value)) return equipmentNames[value as keyof typeof equipmentNames];
    if (field === "kind" && Object.hasOwn(appearanceKinds, value)) return appearanceKinds[value as AppearanceKind].label;
    if (field === "cleaning_type" && Object.hasOwn(hygieneTypes, value)) return hygieneTypes[value as keyof typeof hygieneTypes];
    if (field === "status" && Object.hasOwn(hygieneStatuses, value)) return hygieneStatuses[value as keyof typeof hygieneStatuses];
    if ((field === "status" || appearanceUnitKeys.some(key => key === field)) && Object.hasOwn(appearanceStatuses, value)) return appearanceStatuses[value as keyof typeof appearanceStatuses];
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value.split("-").reverse().join("/");
    if (field === "completed_at") {
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? value : dateTime.format(date);
    }
    if (field === "batch_size" || field === "actual_export_quantity") return value.replace(".", ",");
    return value;
  }
  return typeof value === "number" ? value.toLocaleString("vi-VN") : "—";
}

function HistoryChanges({ entry, item }: { entry: Entry; item: ProductionOrder["item"] }) {
  const kind = entry.new_values?.kind ?? entry.old_values?.kind;
  const unit = typeof kind === "string" && Object.hasOwn(appearanceKinds, kind)
    ? appearanceKinds[kind as AppearanceKind].unit
    : "Viên";
  const changes = Object.entries(fieldsByEntity[entry.entity_type]).filter(([field]) =>
    entry.old_values?.[field] !== entry.new_values?.[field],
  );
  return (
    <>
      {changes.length ? (
        <table className="mt-3 w-full table-fixed border-collapse text-left text-sm">
          <caption className="sr-only">Giá trị trước và sau khi thay đổi</caption>
          <thead>
            <tr className="border-y border-gray-200 bg-gray-50 text-xs text-gray-600">
              <th scope="col" className="w-[32%] px-2 py-2 font-medium">Trường</th>
              <th scope="col" className="px-2 py-2 font-medium">Trước</th>
              <th scope="col" className="px-2 py-2 font-medium">Sau</th>
            </tr>
          </thead>
          <tbody>
            {changes.map(([field, label]) => (
              <tr key={field} className="border-b border-gray-200 align-top">
                <th scope="row" className="px-2 py-2 font-medium wrap-anywhere text-gray-700">{label.replace(/^Viên /, `${unit} `)}</th>
                <td className="px-2 py-2 whitespace-pre-wrap wrap-anywhere text-gray-600">{formatValue(entry.old_values?.[field], field, item)}</td>
                <td className="px-2 py-2 font-medium whitespace-pre-wrap wrap-anywhere text-blue-800">{formatValue(entry.new_values?.[field], field, item)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="mt-3 text-sm text-gray-600">Không có chi tiết trường thay đổi để hiển thị.</p>}
      {(entry.action === "UPDATE" || entry.reason) && (
        <div className="mt-3 text-sm text-gray-700">
          <p className="font-medium">Lý do chỉnh sửa</p>
          <p className="mt-1 whitespace-pre-wrap wrap-anywhere">{entry.reason || "Không ghi nhận lý do"}</p>
        </div>
      )}
    </>
  );
}

function HistoryList({ order, scope }: { order: ProductionOrder; scope: Scope }) {
  const scroll = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const { data, error, size, setSize, mutate, isLoading, isValidating } = useSWRInfinite<HistoryPage>(
    (index, previous) => {
      if (previous && previous.meta.page >= previous.meta.total_pages) return null;
      return `/api/production-orders/${order.id}/history?scope=${scope}&page=${index + 1}`;
    },
    async (url: string) => {
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) throw new Error([401, 403, 404].includes(response.status)
        ? "Bản ghi không còn tồn tại hoặc bạn không có quyền xem lịch sử."
        : "Không thể tải lịch sử chỉnh sửa.");
      return historySchema.parse(await response.json());
    },
    { shouldRetryOnError: false, revalidateOnMount: true, revalidateOnFocus: false, dedupingInterval: 0 },
  );
  const entries = Array.from(new Map(data?.flatMap((page) => page.data).map((entry) => [entry.id, entry])).values());
  const last = data?.at(-1);
  const hasMore = Boolean(last && last.meta.page < last.meta.total_pages);

  useEffect(() => {
    if (!hasMore || isValidating || error || !sentinel.current || !scroll.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void setSize(size + 1).catch(() => null);
    }, { root: scroll.current, rootMargin: "0px 0px 160px 0px" });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [error, hasMore, isValidating, setSize, size]);

  return (
    <div ref={scroll} className="min-h-0 flex-1 overflow-y-auto bg-gray-50 p-4" aria-busy={isLoading || isValidating}>
      {data?.[0]?.scope === "self" && <p className="mb-3 text-xs text-gray-600">Thao tác của tôi</p>}
      {isLoading && !entries.length && <p role="status" className="flex items-center gap-2 p-4 text-sm text-gray-600"><Loader2 aria-hidden="true" className="size-4 animate-spin" /> Đang tải lịch sử chỉnh sửa…</p>}
      {!!entries.length && (
        <ol className="space-y-4">
          {entries.map((entry) => (
            <li key={entry.id} className="rounded-lg border border-gray-200 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold wrap-anywhere">{entry.actor_name || `Người dùng #${entry.actor_id}`}</p>
                  <time dateTime={entry.created_at} className="text-xs text-gray-600">{dateTime.format(new Date(entry.created_at))}</time>
                </div>
                <span className="rounded bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700">{actions[entry.action]}</span>
              </div>
              <p className="mt-2 text-xs wrap-anywhere text-gray-600">{entities[entry.entity_type]} #{entry.entity_id}{entry.entity_name && ` · ${entry.entity_name}`}</p>
              {scope === "lot" ? (
                <details className="group mt-2">
                  <summary className="cursor-pointer text-sm font-medium text-blue-700 hover:underline">
                    <span className="group-open:hidden">Xem thay đổi</span><span className="hidden group-open:inline">Thu gọn</span>
                  </summary>
                  <HistoryChanges entry={entry} item={order.item} />
                </details>
              ) : <HistoryChanges entry={entry} item={order.item} />}
            </li>
          ))}
        </ol>
      )}
      {!isLoading && !error && !entries.length && <p className="rounded-lg border border-dashed border-gray-200 bg-white p-8 text-center text-sm text-gray-600">Chưa có lịch sử chỉnh sửa được ghi nhận cho bản ghi này.</p>}
      {error && (
        <div role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p>{error instanceof Error && !(error instanceof z.ZodError) ? error.message : "Không thể tải lịch sử chỉnh sửa."}</p>
          <Button type="button" disabled={isValidating} onClick={() => void mutate().catch(() => null)} className={`mt-2 h-8 ${outline}`}>
            <RefreshCw aria-hidden="true" /> Thử lại
          </Button>
        </div>
      )}
      {hasMore && !error && <div ref={sentinel} className="mt-4 min-h-px">{isValidating && <p role="status" className="text-center text-sm text-gray-600">Đang tải lịch sử cũ hơn…</p>}</div>}
    </div>
  );
}

export function OrderHistory({ order }: { order: ProductionOrder }) {
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<Scope>("order");
  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (next) setScope("order"); setOpen(next); }}>
      <Dialog.Trigger asChild>
        <Button type="button" aria-label="Lịch sử chỉnh sửa" title="Lịch sử chỉnh sửa" className={`size-8 p-0 shadow-xs has-[>svg]:px-0 ${outline}`}>
          <History aria-hidden="true" />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex h-dvh w-full flex-col border-l border-gray-200 bg-white shadow-lg sm:max-w-[640px]">
          <header className="flex items-start justify-between gap-4 border-b border-gray-200 p-4">
            <div className="min-w-0">
              <Dialog.Title className="flex items-center gap-2 font-semibold"><History aria-hidden="true" className="size-4" /> Lịch sử chỉnh sửa</Dialog.Title>
              <Dialog.Description className="mt-2 text-sm wrap-anywhere text-gray-600">Lệnh sản xuất {order.item.item_code} - {order.batch_number}</Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <Button type="button" aria-label="Đóng lịch sử chỉnh sửa" className="size-8 bg-white p-0 text-gray-700 hover:bg-gray-100 has-[>svg]:px-0"><X aria-hidden="true" /></Button>
            </Dialog.Close>
          </header>
          <div role="group" aria-label="Chế độ xem lịch sử" className="flex gap-2 border-b border-gray-200 px-4 py-3">
            <Button type="button" aria-pressed={scope === "order"} onClick={() => setScope("order")} className={`h-8 ${scope === "lot" ? outline : ""}`}>Thông tin lô</Button>
            <Button type="button" aria-pressed={scope === "lot"} onClick={() => setScope("lot")} className={`h-8 ${scope === "order" ? outline : ""}`}>Toàn bộ lô</Button>
          </div>
          {open && (
            <SWRConfig value={{ provider: () => new Map() }}>
              <HistoryList key={scope} order={order} scope={scope} />
            </SWRConfig>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
