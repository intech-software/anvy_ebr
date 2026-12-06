import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fetchBackend, sessionCookie } from "@/lib/auth";

const productSchema = z.object({
  id: z.number().int().positive(),
  item_code: z.string(),
  item_name: z.string(),
  item_type: z.enum(["BTP", "TP"]).nullable(),
  unit: z.string().nullable(),
  shelf_life_months: z.int32().positive().nullable().default(null),
});

export const productionOrderSchema = z.object({
  id: z.number().int().positive(),
  item: productSchema,
  order_code: z.string().nullable().default(null),
  batch_number: z.string(),
  batch_size: z.string().regex(/^-?\d+(?:\.\d{1,3})?$/),
  unit: z.string(),
  production_date: z.iso.date().nullable().default(null),
  expiry_date: z.iso.date().nullable().default(null),
  creator_name: z.string(),
  created_at: z.iso.datetime(),
  updated_at: z.iso.datetime(),
});

export const productionOrderListSchema = z.object({
  orders: z.array(productionOrderSchema),
  hasMore: z.boolean(),
});

const materialQuantity = z.string().regex(/^\d+(?:\.\d{1,6})?$/);
export const productionOrderMaterialsSchema = z.array(z.object({
  id: z.number().int().positive(),
  material_name: z.string(),
  batch_number: z.string().nullable(),
  planned_quantity: materialQuantity,
  actual_issued_quantity: materialQuantity.nullable(),
  unit: z.string(),
  expiry_date: z.iso.date().nullable(),
  notes: z.string().nullable(),
}));

export type ProductionOrder = z.infer<typeof productionOrderSchema>;
export type OrderProduct = z.infer<typeof productSchema>;
export type OrderProductPage = { items: OrderProduct[]; hasMore: boolean };

export function productionOrdersHref(page: number, id?: number, view?: "new" | "edit" | "materials") {
  const query = new URLSearchParams();
  if (page > 1) query.set("page", String(page));
  if (id !== undefined) query.set("order", String(id));
  if (view) query.set("view", view);
  return query.size ? `/?${query}` : "/";
}

export async function fetchProductionOrders(path: "" | `?${string}` | `/${number}` | `/${number}/materials`, init?: RequestInit) {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) redirect("/login");
  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${token}`);
  const response = await fetchBackend(`/production-orders${path}`, { ...init, headers }).catch(() => null);
  if (response?.status === 401) redirect("/login");
  return response;
}
