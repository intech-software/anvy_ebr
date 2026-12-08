import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { Item } from "@/lib/items";
import type { MixingActivityTemplate } from "@/lib/mixing-activity-templates";
import { formatBatchSize } from "../production-orders/materials-table";
import { AddMixingActivityTemplateDialog } from "./add-mixing-activity-template-dialog";
import { CopyMixingActivityTemplateDialog } from "./copy-mixing-activity-template-dialog";
import { DeleteMixingActivityTemplateDialog } from "./delete-mixing-activity-template-dialog";

export function MixingActivityTemplatesPanel({ item, templates, closeHref, detailHref }: {
  item: Item;
  templates: MixingActivityTemplate[] | undefined;
  closeHref?: string;
  detailHref: (templateId: number) => string;
}) {
  return (
    <article aria-labelledby="mixing-templates-title" className={`mx-auto w-full max-w-4xl rounded-md border border-gray-200 bg-white p-4 shadow-md ${closeHref ? "" : "mt-4"}`}>
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-gray-200 pb-4">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          {closeHref && <Link href={closeHref} aria-label="Quay lại chi tiết hàng hoá" className="grid size-8 shrink-0 place-items-center rounded-md hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600">
            <ArrowLeft aria-hidden="true" size={18} />
          </Link>}
          <div className="min-w-0">
            <h2 id="mixing-templates-title" className={closeHref ? "text-2xl font-bold leading-tight text-blue-600 md:text-3xl" : "pt-1.5 text-sm font-semibold"}>{closeHref ? "Biểu mẫu theo dõi hoạt động pha" : "Biểu mẫu pha chế"}</h2>
            {closeHref && <p className="mt-2 text-sm font-medium wrap-anywhere text-gray-600">{item.item_code} - {item.item_name}</p>}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <CopyMixingActivityTemplateDialog itemId={item.id} itemCode={item.item_code} />
          <AddMixingActivityTemplateDialog itemId={item.id} itemCode={item.item_code} />
        </div>
      </header>
      {templates?.length ? (
        <ul className="divide-y divide-gray-200">
          {templates.map((template) => (
            <li key={template.id} className="flex items-center gap-1 pr-1 hover:bg-gray-50">
              <Link href={detailHref(template.id)} className="flex min-h-16 min-w-0 flex-1 items-center justify-between gap-4 px-3 py-3 text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600">
                <div className="min-w-0">
                  <p className="font-semibold whitespace-pre-wrap wrap-anywhere">{template.description}</p>
                  <p className="mt-1 text-gray-600">Phiên bản {template.version}</p>
                </div>
                <p className="max-w-1/3 shrink-0 text-right wrap-anywhere text-gray-700">{formatBatchSize(template.batch_size)} {template.unit_of_measure}</p>
              </Link>
              <AddMixingActivityTemplateDialog itemId={item.id} itemCode={item.item_code} source={template} />
              <DeleteMixingActivityTemplateDialog itemId={item.id} itemCode={item.item_code} template={template} />
            </li>
          ))}
        </ul>
      ) : (
        <p role={templates ? undefined : "alert"} className="rounded-md border border-dashed border-gray-200 p-6 text-center text-sm text-gray-600">
          {templates ? "Chưa có biểu mẫu pha chế." : "Không thể tải danh sách biểu mẫu pha chế."}
        </p>
      )}
    </article>
  );
}
