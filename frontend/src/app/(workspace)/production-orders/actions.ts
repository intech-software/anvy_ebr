"use server";

import { redirect } from "next/navigation";
import { fetchItems, itemListSchema } from "@/lib/items";
import { fetchProductionOrders, productionOrdersHref, productionOrderSchema, type OrderProductPage } from "@/lib/production-orders";

export async function searchOrderProducts(query: string, page: number): Promise<OrderProductPage | null> {
  if (typeof query !== "string" || !Number.isInteger(page) || page < 1 || page > 42_949_672) return null;
  const params = new URLSearchParams({ q: query.trim().slice(0, 191), page: String(page) });
  const response = await fetchItems(`?${params}`);
  const result = itemListSchema.safeParse(response?.ok ? await response.json().catch(() => null) : null);
  return result.data ?? null;
}

export async function saveProductionOrder(id: number | null, listPage: number, data: FormData) {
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
  if (response?.status === 409) return "Sản phẩm hoặc tài khoản không còn khả dụng.";
  if (!response?.ok) return "Không thể lưu lệnh sản xuất. Vui lòng thử lại.";
  const result = productionOrderSchema.safeParse(await response.json().catch(() => null));
  if (!result.success) return "Không thể xác nhận lệnh sản xuất đã lưu.";
  redirect(productionOrdersHref(id === null ? 1 : listPage, result.data.id));
}

export async function deleteProductionOrder(id: number, listPage: number) {
  const response = await fetchProductionOrders(`/${id}`, { method: "DELETE" });
  if (response?.status !== 204 && response?.status !== 404) {
    return "Không thể xoá lệnh sản xuất. Vui lòng thử lại.";
  }
  redirect(productionOrdersHref(listPage));
}
