import { ArrowLeft, FileText, X } from "lucide-react";
import Link from "next/link";
import type { MixingRecord, MixingRecordsList, MixingRecordStep } from "@/lib/mixing-records";
import { productionOrdersHref, type ProductionOrder } from "@/lib/production-orders";
import { formatBatchSize } from "./materials-table";
import { MixingRecordCompletion } from "./mixing-record-completion";
import { AddMixingRecordDialog, MixingStepPhotoDialog } from "./mixing-record-dialogs";
import { MixingRecordRowMenu } from "./mixing-record-row-menu";

const dateFormatter = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
const photoTimeFormatter = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "2-digit", timeZone: "Asia/Ho_Chi_Minh",
});
const card = "mx-auto w-full max-w-4xl rounded-md border border-gray-200 bg-white p-4 shadow-md";

function StepPhotographers({ photos }: { photos: MixingRecordStep["photos"] }) {
  if (!photos.length) return "—";
  const photographers = new Map<string, Map<string, string>>();
  for (const { photographer_name, created_at } of photos) {
    const times = photographers.get(photographer_name) ?? new Map<string, string>();
    if (created_at) times.set(photoTimeFormatter.format(new Date(created_at)), created_at);
    photographers.set(photographer_name, times);
  }
  return (
    <div className="space-y-2">
      {[...photographers].map(([name, times]) => (
        <div key={name}>
          <span>{name}</span>
          {[...times].map(([label, timestamp]) => (
            <time key={label} dateTime={timestamp} className="mt-1 block text-xs text-gray-600">{label}</time>
          ))}
        </div>
      ))}
    </div>
  );
}

export function MixingRecordsPanel({ order, list, page, keyword, closeHref }: {
  order: ProductionOrder; list?: MixingRecordsList; page: number; keyword?: string; closeHref?: string;
}) {
  const embedded = closeHref === undefined;
  const listHref = productionOrdersHref(page, order.id, "mixing", undefined, keyword);
  return (
    <article aria-labelledby="mixing-records-title" className={`${card}${embedded ? " mt-4" : ""}`}>
      <header className={`flex flex-wrap justify-between gap-3 border-b border-gray-200 ${embedded ? "items-center pb-3" : "items-start pb-4"}`}>
        {closeHref ? (
          <>
            <div>
              <h2 id="mixing-records-title" className="text-2xl font-bold text-blue-600 sm:text-3xl">Phiếu pha chế</h2>
              <p className="mt-1 text-sm text-gray-600">Số lô: {order.batch_number}</p>
            </div>
            <div className="flex items-center gap-2">
              {list && !order.completed_at && <AddMixingRecordDialog orderId={order.id} batchNumber={order.batch_number} templates={list.templates} listHref={listHref} />}
              <Link href={closeHref} aria-label="Đóng phiếu pha chế" className="grid size-8 place-items-center rounded-md hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600"><X aria-hidden="true" size={16} /></Link>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-3">
            <h2 id="mixing-records-title" className="text-sm font-semibold">Phiếu pha chế</h2>
            {list && <span className="rounded-full bg-gray-200 px-3 py-1 text-sm font-semibold text-gray-700">{list.records.length}</span>}
          </div>
        )}
      </header>
      {!embedded && list && !list.templates.length && <p className="mt-3 text-sm text-gray-600">
        Sản phẩm này chưa có biểu mẫu pha chế. <Link href={`/items?item=${order.item.id}&view=mixing-templates`} className="text-blue-700 underline">Mở biểu mẫu của sản phẩm</Link>
      </p>}
      {list?.records.length ? (
        <ul className="mt-2 divide-y divide-gray-200">
          {list.records.map((record) => (
            <li key={record.id} className="flex items-center gap-1 pr-2 hover:bg-gray-50">
              <Link href={productionOrdersHref(page, order.id, embedded ? undefined : "mixing", record.id, keyword)} className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 py-3 text-sm focus-visible:outline-2 focus-visible:outline-blue-600">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <FileText aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-gray-700" />
                  <div className="min-w-0">
                    <p className="font-semibold wrap-anywhere">{record.description}</p>
                    <p className="mt-1 text-gray-600">Phiên bản {record.template_version} · {record.creator_name}</p>
                  </div>
                </div>
                <time className="text-gray-600" dateTime={record.created_at}>{dateFormatter.format(new Date(record.created_at))}</time>
              </Link>
              {!order.completed_at && <MixingRecordRowMenu orderId={order.id} recordId={record.id} description={record.description} />}
            </li>
          ))}
        </ul>
      ) : <p role={list ? undefined : "alert"} className="mt-4 rounded-md border border-dashed border-gray-200 p-6 text-center text-sm text-gray-600">{list ? "Chưa có phiếu pha chế." : "Không thể tải danh sách phiếu pha chế."}</p>}
    </article>
  );
}

export function MixingRecordDetail({ order, record, backHref, fromOrder }: {
  order: ProductionOrder; record?: MixingRecord; backHref: string; fromOrder: boolean;
}) {
  return (
    <article aria-labelledby="mixing-record-title" className={card}>
      <Link href={backHref} className="inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600">
        <ArrowLeft aria-hidden="true" size={16} /> {fromOrder ? "Quay lại chi tiết lô" : "Quay lại danh sách phiếu pha chế"}
      </Link>
      <header className="mt-3 border-b border-gray-400 px-2 pb-2 text-center text-neutral-600">
        <h2 id="mixing-record-title" className="text-2xl font-bold leading-tight">HỒ SƠ LÔ</h2>
        <p className="text-sm font-bold wrap-anywhere uppercase">{order.item.item_name} – <span className="normal-case">Cỡ lô: {formatBatchSize(order.batch_size)} {order.unit}</span></p>
        <p className="text-right font-sans text-sm font-semibold wrap-anywhere">Số lô: {order.batch_number}</p>
      </header>
      {!record ? <p role="alert" className="mt-4 text-sm text-gray-600">Không thể tải chi tiết phiếu pha chế.</p> : (
        <div className="mt-4 overflow-x-auto">
          <table aria-label="Các bước pha chế" className="w-full min-w-[440px] table-fixed border-collapse border border-black text-sm">
            <colgroup><col className="w-1/2" /><col className="w-[14%]" /><col className="w-[14%]" /><col className="w-[22%]" /></colgroup>
            <thead><tr>
              {["Bước tiến hành", "Chụp ảnh", "Xem ảnh", "Người thực hiện"].map((label) => <th key={label} scope="col" className="h-12 border border-black px-2 text-center font-semibold">{label}</th>)}
            </tr></thead>
            {record.stages.map((stage) => (
              <tbody key={stage.id}>
                <tr><th scope="rowgroup" colSpan={4} className="border border-black bg-gray-50 px-2 py-2 text-left font-semibold">Giai đoạn {stage.stage_order}: {stage.stage_name}</th></tr>
                {stage.steps.map((step) => (
                  <tr key={step.id}>
                    <td className="border border-black px-2 py-2 whitespace-pre-wrap wrap-anywhere">Bước {step.step_order}: {step.step_name}</td>
                    <td className="border border-black p-2 text-center">
                      <MixingStepPhotoDialog orderId={order.id} recordId={record.id} batchNumber={order.batch_number} step={step} mode="capture" completed={order.completed_at !== null || record.completed_at !== null} />
                    </td>
                    <td className="border border-black p-2 text-center">
                      <MixingStepPhotoDialog orderId={order.id} recordId={record.id} batchNumber={order.batch_number} step={step} mode="view" />
                    </td>
                    <td className="border border-black px-2 py-2 text-center align-middle wrap-anywhere"><StepPhotographers photos={step.photos} /></td>
                  </tr>
                ))}
                {!stage.steps.length && <tr><td colSpan={4} className="border border-black p-2 text-center text-gray-600">Chưa có bước tiến hành.</td></tr>}
              </tbody>
            ))}
            {!record.stages.length && <tbody><tr><td colSpan={4} className="border border-black p-3 text-center text-gray-600">Chưa có giai đoạn pha chế.</td></tr></tbody>}
          </table>
        </div>
      )}
      {record && (!order.completed_at || record.completed_at) && <MixingRecordCompletion orderId={order.id} recordId={record.id} signer={record.completed_by_name} signedAt={record.completed_at}
        signedLabel={record.completed_at ? photoTimeFormatter.format(new Date(record.completed_at)) : null} />}
    </article>
  );
}
