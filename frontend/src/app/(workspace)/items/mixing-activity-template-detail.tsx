import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { z } from "zod";
import type { Item } from "@/lib/items";
import type { mixingActivityTemplateDetailSchema } from "@/lib/mixing-activity-templates";
import { formatBatchSize } from "../production-orders/materials-table";
import { MixingActivityStageTable } from "./mixing-activity-stage-table";

export function MixingActivityTemplateDetail({ item, template, closeHref }: {
  item: Item;
  template?: z.infer<typeof mixingActivityTemplateDetailSchema>;
  closeHref: string;
}) {
  return (
    <article aria-labelledby="mixing-template-detail-title" className="mx-auto w-full max-w-5xl rounded-md border border-gray-200 bg-white p-4 shadow-md">
      <Link href={closeHref} className="inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600">
        <ArrowLeft aria-hidden="true" size={16} /> Quay lại biểu mẫu pha chế
      </Link>
      {template ? (
        <div className="mt-3 rounded-sm border border-gray-200 bg-gray-50 p-2 sm:p-4">
          <div className="bg-white p-3 sm:p-4">
            <header className="grid items-end gap-2 border-b border-gray-400 px-2 pb-2 text-center text-neutral-600 sm:grid-cols-[1fr_3fr_1fr]">
              <div className="sm:col-start-2">
                <h2 id="mixing-template-detail-title" className="text-2xl font-bold leading-tight">HỒ SƠ LÔ</h2>
                <p className="text-sm font-bold wrap-anywhere uppercase">{item.item_name} – <span className="normal-case">Cỡ lô: {formatBatchSize(template.batch_size)} {template.unit_of_measure}</span></p>
              </div>
              <p className="text-right font-serif text-sm font-semibold italic">Số lô: —</p>
            </header>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-gray-700">
              <span className="font-semibold">Phiên bản {template.version}</span>
              <p className="whitespace-pre-wrap wrap-anywhere">{template.description}</p>
            </div>
            <MixingActivityStageTable key={template.id} itemId={item.id} templateId={template.id} stages={template.stages} />
          </div>
        </div>
      ) : (
        <>
          <h2 id="mixing-template-detail-title" className="mt-3 text-lg font-semibold">Chi tiết biểu mẫu pha chế</h2>
          <p role="alert" className="mt-3 rounded-md border border-dashed border-gray-200 p-6 text-center text-sm text-gray-600">Không thể tải biểu mẫu pha chế.</p>
        </>
      )}
    </article>
  );
}
