"use server";

import { refresh } from "next/cache";
import { featuresSchema, type Feature } from "@/lib/item-features";
import { z } from "zod";
import { fetchItems, itemImportPreviewSchema, itemListSchema, itemSchema, type ItemImportPreview } from "@/lib/items";
import { menuKeyword } from "@/lib/menu-search";
import { mixingActivityTemplateDetailSchema, mixingActivityTemplateSchema, mixingTemplateSourcesSchema, type MixingStageOperation, type MixingStageStepMutation } from "@/lib/mixing-activity-templates";

export async function findFeatureSources(query: string, page: number, prefix: string) {
  if (typeof query !== "string" || !z.int32().positive().safeParse(page).success) return null;
  const params = new URLSearchParams({ q: query.trim().slice(0, 191), page: String(page) });
  if (prefix) params.set("codePrefix", prefix);
  const response = await fetchItems(`?${params}`);
  return response?.ok ? itemListSchema.safeParse(await response.json().catch(() => null)).data ?? null : null;
}

export async function saveFeatures(id: number, input: Pick<Feature, "key" | "enabled" | "required" | "order"> | { sourceId: number }) {
  if (!z.int32().positive().safeParse(id).success) return null;
  const response = await fetchItems(`/${id}/features`, {
    method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
  });
  if (!response?.ok) return null;
  const features = featuresSchema.safeParse(await response.json().catch(() => null)).data;
  if (features) refresh();
  return features ?? null;
}

export async function saveItem(id: number | null, formData: FormData, listPage = 1, originalName?: string, keyword?: string | null) {
  const rawMonths = formData.get("shelf_life_months");
  if (rawMonths !== null && typeof rawMonths !== "string") return "Hạn dùng phải là số tháng nguyên dương.";
  const months = rawMonths?.trim() ? Number(rawMonths) : rawMonths === null ? undefined : null;
  if (months != null && (!Number.isInteger(months) || months < 1 || months > 2_147_483_647)) {
    return "Hạn dùng phải là số tháng nguyên dương hợp lệ.";
  }
  const response = await fetchItems(id === null ? "" : `/${id}`, {
    method: id === null ? "POST" : "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      item_code: formData.get("item_code"),
      item_name: originalName ?? formData.get("item_name"),
      unit: formData.get("unit"),
      packaging_spec: formData.get("packaging_spec"),
      carton_size: formData.get("carton_size"),
      shelf_life_months: months,
    }),
  });

  if (response?.status === 400) return "Vui lòng kiểm tra thông tin hàng hoá.";
  if (response?.status === 404) return "Hàng hoá này không còn tồn tại.";
  if (response?.status === 409) return "Mã hàng đã tồn tại.";
  if (!response?.ok) return "Không thể lưu hàng hoá. Vui lòng thử lại.";

  const result = itemSchema.safeParse(await response.json().catch(() => null));
  if (!result.success) return "Không thể xác nhận hàng hoá đã lưu.";
  refresh();
  if (id === null) return { href: null };
  const query = new URLSearchParams({ item: String(result.data.id) });
  const q = menuKeyword(keyword);
  if (q) query.set("q", q);
  if (Number.isInteger(listPage) && listPage > 1 && listPage <= 42_949_672) {
    query.set("page", String(listPage));
  }
  return { href: `/items?${query}` };
}

export async function deleteItem(id: number, listPage: number, keyword?: string | null) {
  const response = await fetchItems(`/${id}`, { method: "DELETE" });
  if (response?.status === 409) return "Hàng hoá đang được sử dụng.";
  if (response?.status !== 204 && response?.status !== 404) {
    return "Không thể xoá hàng hoá. Vui lòng thử lại.";
  }
  const query = new URLSearchParams();
  const q = menuKeyword(keyword);
  if (q) query.set("q", q);
  if (listPage > 1) query.set("page", String(listPage));
  refresh();
  return { href: query.size ? `/items?${query}` : "/items" };
}

export async function createMixingActivityTemplate(itemId: number, data: FormData) {
  if (!z.int32().positive().safeParse(itemId).success) return "Hàng hoá này không còn tồn tại.";
  const rawVersion = data.get("version");
  const response = await fetchItems(`/${itemId}/mixing-activity-templates`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      submission_id: data.get("submission_id"),
      version: typeof rawVersion === "string" ? Number(rawVersion) : undefined,
      batch_size: data.get("batch_size"),
      unit_of_measure: data.get("unit_of_measure"),
      description: data.get("description"),
    }),
  });
  if (response?.status === 400) return "Vui lòng nhập phiên bản nguyên dương, cỡ lô dương (tối đa 3 chữ số thập phân), đơn vị tính và mô tả.";
  if (response?.status === 404) return "Hàng hoá này không còn tồn tại.";
  if (!response?.ok || !mixingActivityTemplateSchema.safeParse(await response.json().catch(() => null)).success) {
    return "Không thể lưu biểu mẫu pha chế. Vui lòng thử lại.";
  }
  refresh();
  return "";
}

export async function searchMixingTemplateSources(keyword: string, page: number) {
  const filter = z.object({ keyword: z.string().trim().max(191), page: z.int().min(1).max(42_949_672) }).safeParse({ keyword, page });
  if (!filter.success) return null;
  const query = new URLSearchParams({ q: filter.data.keyword, page: String(filter.data.page) });
  const response = await fetchItems(`/mixing-activity-templates?${query}`);
  return response?.ok ? mixingTemplateSourcesSchema.safeParse(await response.json().catch(() => null)).data ?? null : null;
}

export async function copyMixingActivityTemplate(itemId: number, sourceId: number, submissionId: string, fields?: FormData) {
  const id = z.int32().positive();
  if (!id.safeParse(itemId).success || !id.safeParse(sourceId).success || !z.uuid().safeParse(submissionId).success) return "Vui lòng chọn biểu mẫu nguồn.";
  const response = await fetchItems(`/${itemId}/mixing-activity-templates/copy`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      source_template_id: sourceId,
      submission_id: submissionId,
      ...(fields && {
        version: Number(fields.get("version")),
        batch_size: fields.get("batch_size"),
        unit_of_measure: fields.get("unit_of_measure"),
        description: fields.get("description"),
      }),
    }),
    signal: AbortSignal.timeout(35_000),
  });
  return readMixingMutation(response, "Không thể sao chép biểu mẫu pha chế. Vui lòng thử lại.");
}

export async function deleteMixingActivityTemplate(itemId: number, templateId: number, listPage?: number, keyword?: string | null) {
  const id = z.int32().positive();
  if (!id.safeParse(itemId).success || !id.safeParse(templateId).success) return "Không tìm thấy biểu mẫu pha chế.";
  const response = await fetchItems(`/${itemId}/mixing-activity-templates/${templateId}`, { method: "DELETE" });
  if (response?.status === 204 && listPage !== undefined) {
    const query = new URLSearchParams({ item: String(itemId), view: "mixing-templates" });
    const q = menuKeyword(keyword);
    if (q) query.set("q", q);
    if (Number.isInteger(listPage) && listPage > 1 && listPage <= 42_949_672) query.set("page", String(listPage));
    refresh();
    return { href: `/items?${query}` };
  }
  return readMixingMutation(response, "Không thể xóa biểu mẫu pha chế. Vui lòng thử lại.");
}

export async function changeMixingStage(itemId: number, templateId: number, operation: MixingStageOperation) {
  const id = z.int32().positive();
  if (!id.safeParse(itemId).success || !id.safeParse(templateId).success) return "Không tìm thấy biểu mẫu pha chế.";
  const response = await fetchItems(`/${itemId}/mixing-activity-templates/${templateId}/stages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(operation),
  });
  return readMixingStructureMutation(response, itemId, templateId, "Không thể lưu thay đổi giai đoạn. Vui lòng thử lại.");
}

export async function addMixingStageStep(itemId: number, templateId: number, stageId: number, fields: FormData) {
  const rawOrder = fields.get("step_order");
  return saveMixingStageStep(itemId, templateId, stageId, "POST", {
    step_order: typeof rawOrder === "string" ? Number(rawOrder) : undefined,
    step_name: fields.get("step_name"),
    submission_id: fields.get("submission_id"),
  }, "Không thể thêm bước tiến hành. Vui lòng thử lại.");
}

export async function changeMixingStageStep(itemId: number, templateId: number, stageId: number, operation: MixingStageStepMutation) {
  return saveMixingStageStep(itemId, templateId, stageId, "PATCH", operation, "Không thể lưu thay đổi của bước. Vui lòng thử lại.");
}

async function saveMixingStageStep(itemId: number, templateId: number, stageId: number, method: "POST" | "PATCH", body: object, fallback: string) {
  const id = z.int32().positive();
  if (![itemId, templateId, stageId].every((value) => id.safeParse(value).success)) return "Không tìm thấy giai đoạn pha chế.";
  const response = await fetchItems(`/${itemId}/mixing-activity-templates/${templateId}/stages/${stageId}/steps`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return readMixingStructureMutation(response, itemId, templateId, fallback);
}

async function readMixingStructureMutation(response: Response | null, itemId: number, templateId: number, fallback: string) {
  if (!response?.ok) return readMixingMutation(response, fallback);

  const detail = await fetchItems(`/${itemId}/mixing-activity-templates/${templateId}`);
  const result = mixingActivityTemplateDetailSchema.safeParse(detail?.ok ? await detail.json().catch(() => null) : null);
  if (result.success) return result.data.stages;

  refresh();
  return null;
}

async function readMixingMutation(response: Response | null, fallback: string) {
  if (response?.ok) {
    refresh();
    return "";
  }
  if (response && response.status >= 400 && response.status < 500) {
    const parsed = z.object({ message: z.string() }).safeParse(await response.json().catch(() => null));
    if (parsed.success) return parsed.data.message;
  }
  return fallback;
}

type ImportError = { status: "error"; message: string; errors?: { row: number; message: string }[] };

const importErrorSchema = z.object({
  message: z.string(),
  errors: z.array(z.object({ row: z.number().int(), message: z.string() })).optional(),
});
const importResultSchema = z.object({ count: z.number().int().positive() });

function readImportError(response: Response | null, payload: unknown, fallback: string): ImportError {
  if (response?.status === 400 || response?.status === 409) {
    const result = importErrorSchema.safeParse(payload);
    if (result.success) return { status: "error", ...result.data };
  }
  if (response?.status === 413) return { status: "error", message: "Dữ liệu tải lên vượt quá dung lượng cho phép." };
  return { status: "error", message: fallback };
}

export async function previewItems(data: FormData): Promise<{ status: "preview"; preview: ItemImportPreview } | ImportError> {
  const file = data.get("file");
  if (!(file instanceof File) || !file.size || !/\.xlsx$/i.test(file.name)) {
    return { status: "error", message: "Vui lòng chọn một tệp Excel .xlsx." };
  }
  if (file.size > 2 * 1024 * 1024) {
    return { status: "error", message: "Tệp Excel phải có dung lượng tối đa 2 MB." };
  }
  const upload = new FormData();
  upload.set("file", file);
  const response = await fetchItems("/import/preview", { method: "POST", body: upload, signal: AbortSignal.timeout(30_000) });
  const payload: unknown = await response?.json().catch(() => null);
  const result = itemImportPreviewSchema.safeParse(payload);
  if (response?.ok && result.success) return { status: "preview", preview: result.data };
  return readImportError(response, payload, "Không thể tạo bản xem trước danh mục hàng hoá. Vui lòng thử lại.");
}

export async function confirmItemsImport(token: string): Promise<{ status: "success"; count: number } | ImportError> {
  if (typeof token !== "string" || !token || token.length > 16 * 1024 * 1024) {
    return { status: "error", message: "Bản xem trước không hợp lệ. Hãy tải lại tệp." };
  }
  const upload = new FormData();
  upload.set("token", token);
  const response = await fetchItems("/import", { method: "POST", body: upload, signal: AbortSignal.timeout(45_000) });
  const payload: unknown = await response?.json().catch(() => null);
  if (response?.ok) {
    const result = importResultSchema.safeParse(payload);
    if (result.success) {
      refresh();
      return { status: "success", count: result.data.count };
    }
  }
  return readImportError(response, payload, "Không thể nhập danh mục hàng hoá. Vui lòng thử lại.");
}
