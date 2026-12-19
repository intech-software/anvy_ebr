import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { normalizeUnit } from '../normalize-unit';

const mixingUnit = z.enum(['kg', 'Lít', 'gói', 'Chai', 'tuýp', 'Ống', 'viên']);

export const mixingActivityTemplateInput = z.object({
  submission_id: z.uuid().default(randomUUID),
  version: z.int32().positive(),
  batch_size: z
    .string()
    .trim()
    .transform((value) => value.replace(',', '.'))
    .pipe(z.string().regex(/^\d{1,15}(?:\.\d{1,3})?$/))
    .refine((value) => /[1-9]/.test(value)),
  unit_of_measure: z
    .string()
    .trim()
    .transform((unit) => {
      const normalized = normalizeUnit(unit);
      return normalized.toLowerCase() === 'chai' ? 'Chai' : normalized;
    })
    .pipe(mixingUnit),
  description: z.string().trim().min(1).max(2000),
});

export type MixingActivityTemplateInput = z.infer<
  typeof mixingActivityTemplateInput
>;

export const copyMixingActivityTemplateInput = mixingActivityTemplateInput
  .partial()
  .extend({
    submission_id: z.uuid(),
    source_template_id: z.int32().positive(),
  });

export type CopyMixingActivityTemplateInput = z.infer<
  typeof copyMixingActivityTemplateInput
>;
