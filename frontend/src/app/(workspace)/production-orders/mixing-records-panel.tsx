import { ArrowLeft, X } from "lucide-react";
import Link from "next/link";
import type { MixingRecord, MixingRecordsList } from "@/lib/mixing-records";
import { productionOrdersHref, type ProductionOrder } from "@/lib/production-orders";
import { formatBatchSize } from "./materials-table";
import { AddMixingRecordDialog, MixingStepPhotoDialog } from "./mixing-record-dialogs";

const dateFormatter = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
const card = "mx-auto w-full max-w-4xl rounded-md border border-gray-200 bg-white p-4 shadow-md";

export function MixingRecordsPanel({ order, list, page, closeHref }: {
  order: ProductionOrder; list?: MixingRecordsList; page: number; closeHref: string;
}) {
  const listHref = productionOrdersHref(page, order.id, "mixing");
  return (
    <article aria-labelledby="mixing-records-title" className={card}>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-200 pb-4">
        <div>
          <h2 id="mixing-records-title" className="text-2xl font-bold text-blue-600 sm:text-3xl">Phiếu pha chế</h2>
          <p className="mt-1 text-sm text-gray-600">Số lô: {order.batch_number}</p>
        </div>
        <div className="flex items-center gap-2">
          {list && <AddMixingRecordDialog orderId={order.id} batchNumber={order.batch_number} templates={list.templates} listHref={listHref} />}
          <Link href={closeHref} aria-label="Đóng phiếu pha chế" className="grid size-8 place-items-center rounded-md hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600"><X aria-hidden="true" size={16} /></Link>
        </div>
      </header>
      {list && !list.templates.length && <p className="mt-3 text-sm text-gray-600">
        Sản phẩm này chưa có biểu mẫu pha chế. <Link href={`/items?item=${order.item.id}&view=mixing-templates`} className="text-blue-700 underline">Mở biểu mẫu của sản phẩm</Link>
      </p>}
      {list?.records.length ? (
        <ul className="mt-2 divide-y divide-gray-200">
          {list.records.map((record) => (
            <li key={record.id}>
              <Link href={productionOrdersHref(page, order.id, "mixing", record.id)} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 py-3 text-sm hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-600">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold wrap-anywhere">{record.description}</p>
                  <p className="mt-1 text-gray-600">Phiên bản {record.template_version} · {record.creator_name}</p>
                </div>
                <time className="text-gray-600" dateTime={record.created_at}>{dateFormatter.format(new Date(record.created_at))}</time>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p role={list ? undefined : "alert"} className="mt-4 rounded-md border border-dashed border-gray-200 p-6 text-center text-sm text-gray-600">{list ? "Chưa có phiếu pha chế." : "Không thể tải danh sách phiếu pha chế."}</p>}
    </article>
  );
}

export function MixingRecordDetail({ order, record, listHref }: {
  order: ProductionOrder; record?: MixingRecord; listHref: string;
}) {
  return (
    <article aria-labelledby="mixing-record-title" className={card}>
      <Link href={listHref} className="inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600">
        <ArrowLeft aria-hidden="true" size={16} /> Quay lại danh sách phiếu pha chế
      </Link>
      <header className="mt-3 border-b border-gray-400 px-2 pb-2 text-center text-neutral-600">
        <h2 id="mixing-record-title" className="text-2xl font-bold leading-tight">HỒ SƠ LÔ</h2>
        <p className="text-sm font-bold wrap-anywhere uppercase">{order.item.item_name} – <span className="normal-case">Cỡ lô: {formatBatchSize(order.batch_size)} {order.unit}</span></p>
        <p className="text-right font-serif text-sm font-semibold italic">Số lô: {order.batch_number}</p>
      </header>
      {!record ? <p role="alert" className="mt-4 text-sm text-gray-600">Không thể tải chi tiết phiếu pha chế.</p> : (
        <div className="mt-4 overflow-x-auto">
          <table aria-label="Các bước pha chế" className="w-full min-w-[360px] table-fixed border-collapse border border-black text-sm">
            <colgroup><col className="w-3/5" /><col className="w-1/5" /><col className="w-1/5" /></colgroup>
            <thead><tr>
              {["Bước tiến hành", "Hình ảnh", "Người thực hiện"].map((label) => <th key={label} scope="col" className="h-12 border border-black px-2 text-center font-semibold">{label}</th>)}
            </tr></thead>
            {record.stages.map((stage) => (
              <tbody key={stage.id}>
                <tr><th scope="rowgroup" colSpan={3} className="border border-black bg-gray-50 px-2 py-2 text-left font-semibold">Giai đoạn {stage.stage_order}: {stage.stage_name}</th></tr>
                {stage.steps.map((step) => (
                  <tr key={step.id}>
                    <td className="border border-black px-2 py-2 whitespace-pre-wrap wrap-anywhere">Bước {step.step_order}: {step.step_name}</td>
                    <td className="border border-black p-2 text-center">
                      <MixingStepPhotoDialog orderId={order.id} recordId={record.id} batchNumber={order.batch_number} step={step} />
                    </td>
                    <td className="border border-black px-2 py-2 wrap-anywhere">{[...new Set(step.photos.map((photo) => photo.photographer_name))].join(", ") || "—"}</td>
                  </tr>
                ))}
                {!stage.steps.length && <tr><td colSpan={3} className="border border-black p-2 text-center text-gray-600">Chưa có bước tiến hành.</td></tr>}
              </tbody>
            ))}
            {!record.stages.length && <tbody><tr><td colSpan={3} className="border border-black p-3 text-center text-gray-600">Chưa có giai đoạn pha chế.</td></tr></tbody>}
          </table>
        </div>
      )}
    </article>
  );
}
