import { ChevronRight, FileText, X } from "lucide-react";
import Link from "next/link";
import { DetailLayout } from "@/components/detail-layout";
import { fetchItems, itemListSchema, itemSchema } from "@/lib/items";
import { menuKeyword } from "@/lib/menu-search";
import { mixingActivityTemplateDetailSchema, mixingActivityTemplatesSchema } from "@/lib/mixing-activity-templates";
import { z } from "zod";
import { AddItemDialog } from "./add-item-dialog";
import { ItemFeatures } from "./item-features";
import { DeleteItemDialog } from "./delete-item-dialog";
import { EditItemDialog } from "./edit-item-dialog";
import { ItemsImportMenu } from "./items-import-menu";
import { MixingActivityTemplateDetail } from "./mixing-activity-template-detail";
import { MixingActivityTemplatesPanel } from "./mixing-activity-templates-panel";

const buttonClass =
  "inline-flex items-center gap-2 rounded-md border border-gray-200 px-3 py-2 text-sm font-medium hover:bg-gray-50";

export default async function ItemsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const keyword = menuKeyword(params.q);
  const rawPage = typeof params.page === "string" ? Number(params.page) : 1;
  const page = Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= 42_949_672 ? rawPage : 1;
  const rawId = typeof params.item === "string" ? Number(params.item) : 0;
  const creating = params.view === "new";
  const selectedId = !creating && Number.isInteger(rawId) && rawId > 0 && rawId <= 2_147_483_647
    ? rawId
    : null;
  const showDetails = selectedId !== null;
  const editing = params.view === "edit";
  const viewingMixingTemplates = params.view === "mixing-templates" && selectedId !== null;
  const templateId = viewingMixingTemplates && typeof params.template === "string"
    ? z.int32().positive().safeParse(Number(params.template)).data
    : undefined;
  function href({ id, view, template, listPage = page }: { id?: number; view?: string; template?: number; listPage?: number } = {}) {
    const query = new URLSearchParams();
    if (keyword) query.set("q", keyword);
    if (listPage > 1) query.set("page", String(listPage));
    if (id !== undefined) query.set("item", String(id));
    if (view) query.set("view", view);
    if (template !== undefined) query.set("template", String(template));
    return query.size ? `/items?${query}` : "/items";
  }

  const listQuery = new URLSearchParams({ page: String(page) });
  if (keyword) listQuery.set("q", keyword);
  const [listResponse, itemResponse, templatesResponse] = await Promise.all([
    fetchItems(`?${listQuery}`),
    selectedId === null ? null : fetchItems(`/${selectedId}`),
    selectedId === null ? null : fetchItems(templateId === undefined
      ? `/${selectedId}/mixing-activity-templates`
      : `/${selectedId}/mixing-activity-templates/${templateId}`),
  ]);
  if (listResponse?.status === 403 && (await listResponse.json().catch(() => null))?.code === "IP_ACCESS_DENIED") {
    return <p role="alert" className="p-5">IP hiện tại chưa được phép truy cập mã hàng. Vui lòng kết nối mạng được phép.</p>;
  }
  const list = itemListSchema.safeParse(
    listResponse?.ok ? await listResponse.json().catch(() => null) : null,
  );
  const selected = itemSchema.safeParse(
    itemResponse?.ok ? await itemResponse.json().catch(() => null) : null,
  ).data;
  const templatesPayload: unknown = templatesResponse?.ok ? await templatesResponse.json().catch(() => null) : null;
  const templates = templateId === undefined ? mixingActivityTemplatesSchema.safeParse(templatesPayload).data : undefined;
  const template = templateId === undefined ? undefined : mixingActivityTemplateDetailSchema.safeParse(templatesPayload).data;
  const templateHref = (template: number) => href({ id: selectedId ?? undefined, view: "mixing-templates", template });
  const closeHref = href();

  const listPane = (
    <div className="min-w-0">
      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 bg-white p-2">
        <h1 className="flex items-center gap-2 font-medium">
          <ChevronRight aria-hidden="true" size={16} />
          Danh mục hàng hoá
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <ItemsImportMenu />
          <AddItemDialog
            key={creating ? "new" : "list"}
            initialOpen={creating}
            closeHref={closeHref}
          />
        </div>
      </div>

      {!list.success ? (
        <p role="alert" className="p-4 text-sm text-red-700">Không thể tải danh mục hàng hoá.</p>
      ) : (
        <>
          {list.data.items.length ? (
            <ul className="px-2">
              {list.data.items.map((item) => (
                <li key={item.id} className="border-b border-gray-200">
                  <Link
                    href={href({ id: item.id })}
                    scroll={false}
                    aria-current={item.id === selectedId ? "true" : undefined}
                    className={`flex min-h-[100px] items-center gap-4 px-3 py-4 ${item.id === selectedId ? "bg-blue-50 hover:bg-blue-100" : "hover:bg-gray-50"}`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-gray-900">{item.item_name}</p>
                      <p className="mt-1 truncate text-sm text-gray-600">
                        {item.item_code}
                      </p>
                    </div>
                    <span className="max-w-1/3 shrink-0 truncate text-sm text-gray-700">
                      {item.unit ?? "—"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-4 text-center text-sm text-gray-600">{keyword ? "Không tìm thấy hàng hoá phù hợp." : "Chưa có hàng hoá nào."}</p>
          )}
          {(page > 1 || list.data.hasMore) && (
            <nav aria-label="Phân trang hàng hoá" className="flex items-center justify-end gap-3 p-2">
              {page > 1 && <Link href={href({ listPage: page - 1 })} className={buttonClass}>Trang trước</Link>}
              <span className="text-sm text-gray-600">Trang {page}</span>
              {list.data.hasMore && <Link href={href({ listPage: page + 1 })} className={buttonClass}>Trang sau</Link>}
            </nav>
          )}
        </>
      )}
    </div>
  );

  if (!showDetails) {
    return (
      <section className="m-2 min-h-[calc(100%_-_1rem)] overflow-clip rounded-lg bg-white shadow-sm">
        {listPane}
      </section>
    );
  }

  return (
    <section className="m-2 h-[calc(100%_-_1rem)] overflow-hidden rounded-lg bg-white shadow-md">
      <DetailLayout list={listPane}>
        <section aria-label="Chi tiết hàng hoá" className="h-full min-w-0 overflow-auto p-4">
          {selected && viewingMixingTemplates ? (
            templateId === undefined ? (
              <MixingActivityTemplatesPanel item={selected} templates={templates} closeHref={href({ id: selected.id })} detailHref={templateHref} />
            ) : (
              <MixingActivityTemplateDetail item={selected} template={template} closeHref={href({ id: selected.id, view: "mixing-templates" })} listPage={page} />
            )
          ) : (
            <>
              <header className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-2">
                <nav aria-label="Đường dẫn chi tiết hàng hoá" className="flex min-w-0 items-center gap-2 text-sm">
                  <Link href={closeHref} className="min-w-0 truncate rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
                    Danh mục hàng hoá
                  </Link>
                  <ChevronRight aria-hidden="true" size={16} className="shrink-0 text-gray-500" />
                  <span aria-current="page" className="min-w-0 truncate text-gray-600" title={selected?.item_code}>
                    {selected?.item_code ?? "Chi tiết"}
                  </span>
                </nav>
                <div className="flex shrink-0 items-center gap-2">
                  {selected && (
                    <Link href={href({ id: selected.id, view: "mixing-templates" })} aria-label="Biểu mẫu pha chế"
                      className="inline-flex h-8 items-center gap-1.5 rounded-md bg-neutral-900 px-2.5 text-xs font-medium whitespace-nowrap text-white hover:bg-neutral-900/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
                      <FileText aria-hidden="true" size={14} /> BM Pha chế
                    </Link>
                  )}
                  {selected && (
                    <EditItemDialog
                      key={selected.id}
                      item={selected}
                      open={editing}
                      editHref={href({ id: selected.id, view: "edit" })}
                      detailHref={href({ id: selected.id })}
                      listPage={page}
                    />
                  )}
                  {selected && (
                    <DeleteItemDialog
                      key={`delete-${selected.id}`}
                      id={selected.id}
                      name={selected.item_name}
                      listPage={page}
                    />
                  )}
                  <Link
                    href={closeHref}
                    aria-label="Đóng chi tiết"
                    title="Đóng chi tiết"
                    className="grid size-9 place-items-center rounded-md hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <X aria-hidden="true" size={20} />
                  </Link>
                </div>
              </header>

              {selected ? (
                <article className="mx-auto mt-4 w-full max-w-4xl rounded-md border border-gray-200 bg-white p-4 shadow-md">
                  <h2 className="border-b border-gray-300 pb-3 text-center text-xl leading-tight font-bold wrap-anywhere text-blue-600 sm:text-2xl">
                    {selected.item_code} - {selected.item_name}
                  </h2>
                  <dl className="space-y-4 py-4">
                    {([
                      ["Mã hàng hóa", selected.item_code],
                      ["Tên hàng hóa", selected.item_name],
                      ["Đơn vị tính", selected.unit ?? "—"],
                      ["Quy cách đóng gói", selected.packaging_spec ?? "—"],
                      ["Cỡ thùng carton", selected.carton_size ?? "—"],
                      ["Hạn dùng", selected.shelf_life_months === null ? "—" : `${selected.shelf_life_months} tháng`],
                    ] as const).map(([label, value]) => (
                      <div key={label} className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-3 md:grid-cols-[minmax(0,13.75rem)_minmax(0,1fr)]">
                        <dt className="font-semibold wrap-anywhere text-gray-600">{label}</dt>
                        <dd className="whitespace-pre-line wrap-anywhere text-gray-800">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </article>
              ) : (
                <p role="alert" className="mt-4 rounded-md border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700">
                  {itemResponse?.status === 404 ? "Hàng hoá này không còn tồn tại." : "Không thể tải chi tiết hàng hoá."}
                </p>
              )}
              {selected?.features && <ItemFeatures key={selected.id} itemId={selected.id} code={selected.item_code} initial={selected.features} />}
              {selected && <MixingActivityTemplatesPanel item={selected} templates={templates} detailHref={templateHref} />}
            </>
          )}
        </section>
      </DetailLayout>
    </section>
  );
}
