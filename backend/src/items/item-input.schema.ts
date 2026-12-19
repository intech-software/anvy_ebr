import { z } from 'zod';
import { normalizeUnit } from '../normalize-unit';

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
  unit: optionalItemText.transform((unit) =>
    unit ? normalizeUnit(unit) : null,
  ),
  packaging_spec: optionalItemText,
  carton_size: optionalItemText,
  shelf_life_months: z.int32().positive().nullable().optional(),
});

export type ItemInput = z.output<typeof itemInputSchema>;
