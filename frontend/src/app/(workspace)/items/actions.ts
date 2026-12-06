"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fetchItems, itemSchema } from "@/lib/items";

export async function saveItem(id: number | null, formData: FormData, listPage = 1, originalName?: string) {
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
      item_type: formData.get("item_type") || null,
      unit: formData.get("unit"),
      packaging_spec: formData.get("packaging_spec"),
      carton_size: formData.get("carton_size"),
      shelf_life_months: months,
    }),
  });

  if (response?.status === 400) return "Vui lòng kiểm tra thông tin hàng hoá.";
  if (response?.status === 404) return "Hàng hoá này không còn tồn tại.";
  if (response?.status === 409) return "Mã hàng đã tồn tại với loại hàng hoá này.";
  if (!response?.ok) return "Không thể lưu hàng hoá. Vui lòng thử lại.";

  const result = itemSchema.safeParse(await response.json().catch(() => null));
  if (!result.success) return "Không thể xác nhận hàng hoá đã lưu.";
  if (id === null) {
    refresh();
    return "";
  }
  const query = new URLSearchParams({ item: String(result.data.id) });
  if (Number.isInteger(listPage) && listPage > 1 && listPage <= 42_949_672) {
    query.set("page", String(listPage));
  }
  redirect(`/items?${query}`);
}

export async function deleteItem(id: number, listPage: number) {
  const response = await fetchItems(`/${id}`, { method: "DELETE" });
  if (response?.status === 409) return "Hàng hoá đang được sử dụng.";
  if (response?.status !== 204 && response?.status !== 404) {
    return "Không thể xoá hàng hoá. Vui lòng thử lại.";
  }
  redirect(listPage > 1 ? `/items?page=${listPage}` : "/items");
}

type ImportState =
  | { status: "success"; count: number }
  | { status: "error"; message: string; errors?: { row: number; message: string }[] };

const importErrorSchema = z.object({
  message: z.string(),
  errors: z.array(z.object({ row: z.number().int(), message: z.string() })).optional(),
});
const importResultSchema = z.object({ count: z.number().int().positive() });

export async function importItems(_previous: ImportState | null, data: FormData): Promise<ImportState> {
  const file = data.get("file");
  if (!(file instanceof File) || !file.size || !/\.xlsx$/i.test(file.name)) {
    return { status: "error", message: "Vui lòng chọn một tệp Excel .xlsx." };
  }
  if (file.size > 2 * 1024 * 1024) {
    return { status: "error", message: "Tệp Excel phải có dung lượng tối đa 2 MB." };
  }
  const upload = new FormData();
  upload.set("file", file);
  const response = await fetchItems("/import", { method: "POST", body: upload });
  const payload: unknown = await response?.json().catch(() => null);
  if (response?.ok) {
    const result = importResultSchema.safeParse(payload);
    if (result.success) {
      refresh();
      return { status: "success", count: result.data.count };
    }
  }
  if (response?.status === 400 || response?.status === 409) {
    const result = importErrorSchema.safeParse(payload);
    if (result.success) return { status: "error", ...result.data };
  }
  if (response?.status === 413) {
    return { status: "error", message: "Tệp Excel phải có dung lượng tối đa 2 MB." };
  }
  return { status: "error", message: "Không thể nhập danh mục hàng hoá. Vui lòng thử lại." };
}
