"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { fetchItems, itemSchema } from "@/lib/items";

export async function saveItem(id: number | null, formData: FormData, listPage = 1) {
  const response = await fetchItems(id === null ? "" : `/${id}`, {
    method: id === null ? "POST" : "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      item_code: formData.get("item_code"),
      item_name: formData.get("item_name"),
      unit: formData.get("unit"),
    }),
  });

  if (response?.status === 400) return "Vui lòng kiểm tra mã, tên và đơn vị tính.";
  if (response?.status === 403) return id === null ? "Bạn chưa có quyền thêm hàng hoá." : "Bạn chưa có quyền sửa hàng hoá.";
  if (response?.status === 404) return "Hàng hoá này không còn tồn tại.";
  if (response?.status === 409) return "Mã hàng đã tồn tại.";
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
  if (response?.status === 403) return "Bạn chưa có quyền xoá hàng hoá.";
  if (response?.status === 409) return "Hàng hoá đang được sử dụng.";
  if (response?.status !== 204 && response?.status !== 404) {
    return "Không thể xoá hàng hoá. Vui lòng thử lại.";
  }
  redirect(listPage > 1 ? `/items?page=${listPage}` : "/items");
}
