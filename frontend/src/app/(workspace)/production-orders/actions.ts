"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { fetchItems, itemListSchema } from "@/lib/items";
import { menuKeyword } from "@/lib/menu-search";
import { fetchProductionOrders, productionOrdersHref, productionOrderSchema, productionOrderImportPreviewSchema, type ProductionOrderImportPreview, type OrderProductPage } from "@/lib/production-orders";
import { weighingPhotosPath, weighingPhotosSchema } from "@/lib/weighing-photos";

const importResultSchema = z.object({ id: z.number().int().positive(), materialCount: z.number().int().positive() });
const importErrorSchema = z.object({ message: z.string() });

function readImportError(response: Response | null, body: unknown, fallback: string) {
  if (response?.status === 403) return "Bạn chưa có quyền thêm nguyên liệu vào phiếu cân.";
  if (response?.status === 413) return "Dữ liệu tải lên vượt quá dung lượng cho phép.";
  if (response?.status === 422) return "Hạn sử dụng phải bằng hoặc sau ngày sản xuất.";
  if (response && [400, 404, 409].includes(response.status)) {
    const error = importErrorSchema.safeParse(body);
    if (error.success) return error.data.message;
  }
  return fallback;
}

export async function previewProductionOrder(data: FormData): Promise<{ preview: ProductionOrderImportPreview | null; error: string }> {
  const file = data.get("file");
  if (!(file instanceof File) || !file.size || file.size > 5 * 1024 * 1024 || !/\.xlsx$/i.test(file.name)) {
    return { preview: null, error: "Vui lòng chọn một tệp Excel .xlsx tối đa 5 MB." };
  }
  const upload = new FormData();
  upload.set("file", file);
  const response = await fetchProductionOrders("/import/preview", { method: "POST", body: upload, signal: AbortSignal.timeout(30_000) });
  const body: unknown = await response?.json().catch(() => null);
  const result = productionOrderImportPreviewSchema.safeParse(body);
  if (response?.ok && result.success) return { preview: result.data, error: "" };
  return { preview: null, error: readImportError(response, body, "Không thể tạo bản xem trước. Vui lòng thử lại.") };
}

export async function confirmProductionOrderImport(token: string, keyword?: string | null) {
  if (typeof token !== "string" || !token || token.length > 16 * 1024 * 1024) {
    return "Bản xem trước không hợp lệ. Hãy tải lại tệp.";
  }
  const upload = new FormData();
  upload.set("token", token);
  const response = await fetchProductionOrders("/import", { method: "POST", body: upload, signal: AbortSignal.timeout(30_000) });
  const body: unknown = await response?.json().catch(() => null);
  if (response?.ok) {
    const result = importResultSchema.safeParse(body);
    if (result.success) {
      refresh();
      return { href: productionOrdersHref(1, result.data.id, undefined, undefined, menuKeyword(keyword)), count: result.data.materialCount };
    }
    return "Không thể xác nhận kết quả nhập lệnh sản xuất.";
  }
  return readImportError(response, body, "Không thể nhập lệnh sản xuất. Vui lòng thử lại.");
}

export async function searchOrderProducts(query: string, page: number): Promise<OrderProductPage | null> {
  if (typeof query !== "string" || !Number.isInteger(page) || page < 1 || page > 42_949_672) return null;
  const params = new URLSearchParams({ q: query.trim().slice(0, 191), page: String(page) });
  const response = await fetchItems(`?${params}`);
  const result = itemListSchema.safeParse(response?.ok ? await response.json().catch(() => null) : null);
  return result.data ?? null;
}

export async function saveProductionOrder(id: number | null, listPage: number, data: FormData, keyword?: string | null) {
  const response = await fetchProductionOrders(id === null ? "" : `/${id}`, {
    method: id === null ? "POST" : "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      item_id: Number(data.get("item_id")),
      order_code: data.get("order_code"),
      batch_number: data.get("batch_number"),
      batch_size: data.get("batch_size"),
      unit: data.get("unit"),
      production_date: data.get("production_date") || null,
      expiry_date: data.get("expiry_date") || null,
    }),
  });
  if (response?.status === 400) return "Vui lòng kiểm tra thông tin lệnh sản xuất.";
  if (response?.status === 422) return "Hạn sử dụng phải bằng hoặc sau ngày sản xuất.";
  if (response?.status === 404) return "Lệnh sản xuất này không còn tồn tại.";
  if (response?.status === 409) return readImportError(response, await response.json().catch(() => null), "Sản phẩm hoặc tài khoản không còn khả dụng.");
  if (!response?.ok) return "Không thể lưu lệnh sản xuất. Vui lòng thử lại.";
  const result = productionOrderSchema.safeParse(await response.json().catch(() => null));
  if (!result.success) return "Không thể xác nhận lệnh sản xuất đã lưu.";
  refresh();
  return { href: productionOrdersHref(id === null ? 1 : listPage, result.data.id, undefined, undefined, menuKeyword(keyword)) };
}

export async function completeProductionOrder(id: number) {
  if (!z.int32().positive().safeParse(id).success) return "Lệnh sản xuất không hợp lệ.";
  const response = await fetchProductionOrders(`/${id}/complete`, { method: "PATCH", signal: AbortSignal.timeout(40_000) });
  if (!response) return "Chưa nhận được xác nhận từ máy chủ. Vui lòng thử lại.";
  if (!response.ok) {
    if (response.status === 404) return "Lệnh sản xuất này không còn tồn tại.";
    if (response.status === 409) {
      const result = importErrorSchema.safeParse(await response.json().catch(() => null));
      if (result.success) return result.data.message;
    }
    return "Không thể kết thúc sản xuất. Vui lòng thử lại.";
  }
  refresh();
  return null;
}

export async function deleteProductionOrder(id: number, listPage: number, keyword?: string | null) {
  const response = await fetchProductionOrders(`/${id}`, { method: "DELETE" });
  if (response?.status !== 204 && response?.status !== 404) {
    return readImportError(response, await response?.json().catch(() => null), "Không thể xoá lệnh sản xuất. Vui lòng thử lại.");
  }
  refresh();
  return { href: productionOrdersHref(listPage, undefined, undefined, undefined, menuKeyword(keyword)) };
}

export async function addProductionOrderMaterial(id: number, data: FormData) {
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) return "Lệnh sản xuất không hợp lệ.";
  const response = await fetchProductionOrders(`/${id}/materials`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      material_name: data.get("material_name"),
      batch_number: data.get("batch_number"),
      expiry_date: data.get("expiry_date") || null,
      actual_export_quantity: data.get("actual_export_quantity")?.toString().trim() || null,
    }),
  });
  if (response?.status === 403) return "Bạn chưa có quyền thêm nguyên liệu vào phiếu cân.";
  if (response?.status === 400) return "Vui lòng kiểm tra thông tin nguyên liệu.";
  if (response?.status === 404) return "Lệnh sản xuất này không còn tồn tại.";
  if (response?.status === 409) return importErrorSchema.safeParse(await response.json().catch(() => null)).data?.message ?? "Không thể thêm nguyên liệu.";
  if (!response?.ok) return "Không thể thêm nguyên liệu. Vui lòng thử lại.";
  refresh();
  return "";
}

export async function updateProductionOrderMaterial(orderId: number, materialId: number, data: FormData) {
  return changeProductionOrderMaterial(orderId, materialId, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      material_name: data.get("material_name"),
      batch_number: data.get("batch_number"),
      actual_export_quantity: data.has("actual_export_quantity") ? data.get("actual_export_quantity")?.toString().trim() || null : undefined,
      unit: data.get("unit"),
      expiry_date: data.get("expiry_date") || null,
    }),
  });
}

export async function deleteProductionOrderMaterial(orderId: number, materialId: number) {
  return changeProductionOrderMaterial(orderId, materialId, { method: "DELETE" });
}

async function changeProductionOrderMaterial(orderId: number, materialId: number, init: RequestInit) {
  const id = z.int32().positive();
  if (!id.safeParse(orderId).success || !id.safeParse(materialId).success) return "Nguyên liệu không hợp lệ.";
  const response = await fetchProductionOrders(`/${orderId}/materials/${materialId}`, init);
  if (response?.ok) {
    refresh();
    return "";
  }
  if (response?.status === 404) return "Nguyên liệu không còn tồn tại trong phiếu cân.";
  if (response?.status === 403) return init.method === "DELETE" ? "Bạn chưa có quyền xóa nguyên liệu." : "Bạn chưa có quyền sửa nguyên liệu.";
  if (response?.status === 400 || response?.status === 409) {
    return importErrorSchema.safeParse(await response.json().catch(() => null)).data?.message ?? "Vui lòng kiểm tra thông tin nguyên liệu.";
  }
  return init.method === "DELETE" ? "Không thể xóa nguyên liệu. Vui lòng thử lại." : "Không thể lưu thay đổi. Vui lòng thử lại.";
}

const materialsImportResult = z.object({
  materialCount: z.number().int().positive(),
  alreadyImported: z.boolean(),
});

export async function importProductionOrderMaterials(id: number, data: FormData) {
  if (!z.int32().positive().safeParse(id).success) {
    return { error: "Lệnh sản xuất không hợp lệ." };
  }
  const file = data.get("file");
  if (!(file instanceof File) || !file.size || file.size > 2 * 1024 * 1024 || !/\.xlsx$/i.test(file.name)) {
    return { error: "Vui lòng chọn một tệp Excel .xlsx tối đa 2 MB." };
  }
  const upload = new FormData();
  upload.set("file", file);
  const response = await fetchProductionOrders(`/${id}/materials/import`, {
    method: "POST",
    body: upload,
    signal: AbortSignal.timeout(30_000),
  });
  const body: unknown = await response?.json().catch(() => null);
  if (response?.status === 404) return { error: "Lệnh sản xuất này không còn tồn tại." };
  if (!response?.ok) {
    return { error: readImportError(response, body, "Không thể nhập phiếu cân. Vui lòng thử lại.") };
  }
  const result = materialsImportResult.safeParse(body);
  if (!result.success) return { error: "Không thể xác nhận kết quả nhập phiếu cân." };
  refresh();
  return { result: result.data };
}

const weighingPhotoIds = z.array(z.int32().positive());

export async function checkWeighingPhotoCapture(orderId: number) {
  if (!weighingPhotoIds.safeParse([orderId]).success) return "unavailable";
  const response = await fetchProductionOrders(`/${orderId}`);
  const result = productionOrderSchema.pick({ completed_at: true }).safeParse(
    response?.ok ? await response.json().catch(() => null) : null,
  );
  if (!result.success) return "unavailable";
  return result.data.completed_at === null ? "open" : "completed";
}

export async function listWeighingPhotos(orderId: number, materialId: number) {
  if (!weighingPhotoIds.safeParse([orderId, materialId]).success) return null;
  const response = await fetchProductionOrders(weighingPhotosPath(orderId, materialId));
  if (!response?.ok) return null;
  return weighingPhotosSchema.safeParse(await response.json().catch(() => null)).data ?? null;
}

export async function deleteWeighingPhoto(orderId: number, materialId: number, photoId: number) {
  if (!weighingPhotoIds.safeParse([orderId, materialId, photoId]).success) {
    return "Không tìm thấy ảnh cân của nguyên liệu.";
  }

  const response = await fetchProductionOrders(`${weighingPhotosPath(orderId, materialId)}/${photoId}`, { method: "DELETE" });
  if (response?.ok) return null;
  if (response?.status === 404) return "Ảnh cân không còn tồn tại.";
  return readImportError(response, await response?.json().catch(() => null), "Không thể xóa ảnh cân. Vui lòng thử lại.");
}
