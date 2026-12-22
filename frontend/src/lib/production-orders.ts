import { cookies } from "next/headers";
import { featuresSchema } from "./item-features";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fetchBackend, accessTokenCookie } from "@/lib/auth";

const productSchema = z.object({
  id: z.number().int().positive(),
  item_code: z.string(),
  item_name: z.string(),
  unit: z.string().nullable(),
  shelf_life_months: z.int32().positive().nullable().default(null),
});

export const productionOrderSchema = z.object({
  features: featuresSchema.optional(),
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
  completed_at: z.iso.datetime().nullable(),
});

export const productionOrderListSchema = z.object({
  orders: z.array(productionOrderSchema),
  hasMore: z.boolean(),
});

const productionOrderMaterialSchema = z.object({
  id: z.number().int().positive(),
  material_name: z.string(),
  batch_number: z.string().nullable(),
  expiry_date: z.iso.date().nullable(),
  actual_export_quantity: z.string().regex(/^-?\d{1,15}(?:\.\d{1,6})?$/).nullable().default(null),
  actual_export_rows: z.number().int().positive().default(1),
  unit: z.string().nullable().default(null),
});
export const productionOrderMaterialsSchema = z.array(productionOrderMaterialSchema.extend({
  photo_count: z.number().int().nonnegative().default(0),
  photo_previews: z.array(z.object({ id: z.number().int().positive() })).default([]),
}));

export type ProductionOrderMaterial = z.infer<typeof productionOrderMaterialsSchema>[number];

export const materialPermissionsSchema = z.object({
  canCreate: z.boolean(),
  canUpdate: z.boolean(),
  canDelete: z.boolean(),
});

export type MaterialPermissions = z.infer<typeof materialPermissionsSchema>;

export const productionOrderImportPreviewSchema = z.object({
  token: z.string().min(1).nullable(),
  blockedReason: z.string().nullable(),
  order: productionOrderSchema.pick({
    id: true, order_code: true, batch_number: true, batch_size: true, unit: true,
    production_date: true, expiry_date: true,
  }).extend({
    id: z.number().int().positive().nullable(),
    product_code: z.string(),
    product_name: z.string(),
  }),
  materials: z.array(productionOrderMaterialSchema.omit({ id: true })).min(1),
});

export type ProductionOrderImportPreview = z.infer<typeof productionOrderImportPreviewSchema>;

export type ProductionOrder = z.infer<typeof productionOrderSchema>;
export type OrderProduct = z.infer<typeof productSchema>;
export type OrderProductPage = { items: OrderProduct[]; hasMore: boolean };

export function productionOrdersHref(page: number, id?: number, view?: "new" | "edit" | "materials" | "import" | "mixing", mixingRecord?: number, keyword?: string) {
  const query = new URLSearchParams();
  if (keyword) query.set("q", keyword);
  if (page > 1) query.set("page", String(page));
  if (id !== undefined) query.set("order", String(id));
  if (view) query.set("view", view);
  if (mixingRecord !== undefined) query.set("mixingRecord", String(mixingRecord));
  return query.size ? `/?${query}` : "/";
}

type PhotoSizeQuery = "" | "?size=thumbnail";
type MixingRecordPath = `/${number}/mixing-records${"" | `/${number}` | `/${number}/complete` | `/${number}/steps/${number}/photos/${number}${PhotoSizeQuery}`}`;
type ProductionOrderPath = "" | "/import" | "/import/preview" | "/material-permissions" | `?${string}` | `/${number}` | `/${number}/complete` | `/${number}/weighing-report.pdf` | `/${number}/materials${"" | "/template" | "/import" | `/${number}`}` | `/${number}/materials/${number}/photos` | `/${number}/materials/${number}/photos/${number}${PhotoSizeQuery}` | `/${number}/hygiene-checks` | `/${number}/hygiene-checks/${number}/photos/${number}${PhotoSizeQuery}` | `/${number}/appearance-checks` | `/${number}/appearance-checks/${number}/photos/${number}${PhotoSizeQuery}` | `/${number}/equipment-parameters` | `/${number}/equipment-parameters/${number}/photos/${number}${PhotoSizeQuery}` | MixingRecordPath;

export async function fetchProductionOrders(path: ProductionOrderPath, init?: RequestInit) {
  const token = (await cookies()).get(accessTokenCookie)?.value;
  if (!token) redirect("/login");
  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${token}`);
  const response = await fetchBackend(`/production-orders${path}`, { ...init, headers }).catch(() => null);
  if (response?.status === 401) redirect("/login");
  return response;
}
