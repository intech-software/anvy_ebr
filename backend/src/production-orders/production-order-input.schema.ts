import { Prisma } from '@prisma/client';
import { z } from 'zod';

export const idSchema = z.number().int().positive().max(2147483647);
const optionalDate = z.iso
  .date()
  .refine((date) => date >= '1000-01-01')
  .transform((date) => new Date(`${date}T00:00:00.000Z`))
  .nullable()
  .optional();
export const orderSchema = z.object({
  item_id: idSchema,
  order_code: z
    .string()
    .trim()
    .max(191)
    .nullable()
    .transform((value) => value || null)
    .optional(),
  batch_number: z.string().trim().min(1).max(191),
  batch_size: z
    .string()
    .trim()
    .regex(/^\d{1,15}(?:[.,]\d{1,3})?$/)
    .transform((size) => new Prisma.Decimal(size.replace(',', '.')))
    .refine((size) => size.greaterThan(0)),
  unit: z.string().trim().min(1).max(191),
  production_date: optionalDate,
  expiry_date: optionalDate,
});

const materialQuantity = z
  .string()
  .trim()
  .regex(/^\d{1,12}(?:[.,]\d{1,6})?$/)
  .transform((quantity) => new Prisma.Decimal(quantity.replace(',', '.')));
export const materialSchema = z.object({
  material_name: z.string().trim().min(1).max(191),
  batch_number: z
    .string()
    .trim()
    .max(191)
    .transform((value) => value || null),
  planned_quantity: materialQuantity,
  actual_issued_quantity: materialQuantity.nullable(),
  unit: z.string().trim().min(1).max(191),
  expiry_date: optionalDate,
  notes: z
    .string()
    .trim()
    .max(4000)
    .transform((value) => value || null),
});
