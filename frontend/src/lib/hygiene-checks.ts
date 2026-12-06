import { z } from "zod";

export const hygieneTypes = { START_BATCH: "Đầu lô", START_SHIFT: "Đầu ca", END_BATCH: "Hết lô", END_SHIFT: "Hết ca" } as const;
export const hygieneStatuses = { CLEAN: "Sạch", NOT_CLEAN: "Không sạch" } as const;

export const hygieneCheckSchema = z.object({
  id: z.int32().positive(),
  object_name: z.string(),
  cleaning_type: z.enum(Object.keys(hygieneTypes) as (keyof typeof hygieneTypes)[]),
  status: z.enum(Object.keys(hygieneStatuses) as (keyof typeof hygieneStatuses)[]),
  checker_name: z.string(),
  created_at: z.iso.datetime(),
  updated_at: z.iso.datetime(),
  photos: z.array(z.object({ id: z.int32().positive() })),
});

export type HygieneCheck = z.infer<typeof hygieneCheckSchema>;
export const hygieneChecksSchema = z.array(hygieneCheckSchema);

export function hygieneChecksPath(orderId: number) {
  return `/${orderId}/hygiene-checks` as const;
}

export const hygieneIdSchema = z.int32().positive();
