import { cookies } from "next/headers";
import { featuresSchema } from "./item-features";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fetchBackend, accessTokenCookie } from "@/lib/auth";

export const itemSchema = z.object({
  features: featuresSchema.optional(),
  id: z.number().int().positive(),
  item_code: z.string(),
  item_name: z.string(),
  unit: z.string().nullable(),
  packaging_spec: z.string().nullable().default(null),
  carton_size: z.string().nullable().default(null),
  shelf_life_months: z.int32().positive().nullable().default(null),
});

export type Item = z.infer<typeof itemSchema>;

export const itemListSchema = z.object({
  items: z.array(itemSchema),
  hasMore: z.boolean(),
});

export const itemImportPreviewSchema = z.object({
  token: z.string().min(1).nullable(),
  rows: z.array(z.object({
    number: z.number().int().min(2),
    status: z.enum(["eligible", "duplicate", "invalid"]),
    message: z.string().nullable(),
    values: z.object({
      item_code: z.string(),
      item_name: z.string(),
      unit: z.string(),
      packaging_spec: z.string(),
      carton_size: z.string(),
      shelf_life_months: z.string(),
    }),
  })).min(1),
});

export type ItemImportPreview = z.infer<typeof itemImportPreviewSchema>;

type MixingTemplatePath = `/mixing-activity-templates?${string}` | `/${number}/mixing-activity-templates${"" | "/copy" | `/${number}` | `/${number}/stages${"" | `/${number}/steps`}`}`;

export async function fetchItems(path: "" | `?${string}` | `/${number}` | `/${number}/features` | MixingTemplatePath | "/template" | "/import" | "/import/preview", init?: RequestInit) {
  const token = (await cookies()).get(accessTokenCookie)?.value;
  if (!token) redirect("/login");

  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${token}`);
  const response = await fetchBackend(`/items${path}`, { ...init, headers }).catch(() => null);
  if (response?.status === 401) redirect("/login");
  return response;
}
