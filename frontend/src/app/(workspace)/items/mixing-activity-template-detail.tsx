import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { z } from "zod";
import type { Item } from "@/lib/items";
import type { mixingActivityTemplateDetailSchema } from "@/lib/mixing-activity-templates";
import { formatBatchSize } from "../production-orders/materials-table";
import { DeleteMixingActivityTemplateDialog } from "./delete-mixing-activity-template-dialog";
import { MixingActivityStageTable } from "./mixing-activity-stage-table";

export function MixingActivityTemplateDetail({ item, template, closeHref, listPage }: {
  item: Item;
  template?: z.infer<typeof mixingActivityTemplateDetailSchema>;
  closeHref: string;
  listPage: number;
}) {
  return (
    <article aria-labelledby="mixing-template-detail-title" className="mx-auto w-full max-w-5xl rounded-md border border-gray-200 bg-white p-4 shadow-md">
      <div className="flex items-center justify-between gap-2">
        <Link href={closeHref} className="inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600">
          <ArrowLeft aria-hidden="true" size={16} /> Quay lại biểu mẫu pha chế
        </Link>
        {template && <DeleteMixingActivityTemplateDialog itemId={item.id} itemCode={item.item_code} template={template} listPage={listPage} />}
      </div>
      {template ? (
        <div className="mt-3 rounded-sm border border-gray-200 bg-gray-50 p-2 sm:p-4">
          <div className="bg-white p-3 sm:p-4">
            <header className="border-b border-gray-400 px-2 pb-2 text-center text-neutral-600">
              <h2 id="mixing-template-detail-title" className="text-2xl font-bold leading-tight">HỒ SƠ LÔ</h2>
              <p className="text-sm font-bold wrap-anywhere uppercase">{item.item_name} – <span className="normal-case">Cỡ lô: {formatBatchSize(template.batch_size)} {template.unit_of_measure}</span></p>
            </header>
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
