import { ItemType } from '@prisma/client';
import { z } from 'zod';

const optionalItemText = z
  .string()
  .trim()
  .max(191)
  .nullable()
  .transform((value) => value || null)
  .optional();

export const itemInputSchema = z.object({
  item_code: z.string().trim().min(1).max(191),
  item_name: z.string().trim().min(1).max(1000),
  item_type: z
    .enum([ItemType.BTP, ItemType.TP])
    .nullable()
    .transform((value) => value ?? ItemType.UNCLASSIFIED)
    .optional(),
  unit: optionalItemText.transform((unit) => unit ?? null),
  packaging_spec: optionalItemText,
  carton_size: optionalItemText,
  shelf_life_months: z.int32().positive().nullable().optional(),
});

export type ItemInput = z.output<typeof itemInputSchema>;
