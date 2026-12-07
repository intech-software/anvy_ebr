import { z } from "zod";

export const mixingActivityTemplateUnits = ["kg", "Lít", "gói", "lọ", "tuýp", "Ống", "viên"] as const;

export const mixingActivityTemplateSchema = z.object({
  id: z.int32().positive(),
  version: z.int32().positive(),
  batch_size: z.string().regex(/^\d{1,15}(?:\.\d{1,3})?$/),
  unit_of_measure: z.enum(mixingActivityTemplateUnits),
  description: z.string(),
});

export const mixingActivityTemplatesSchema = z.array(mixingActivityTemplateSchema);
export type MixingActivityTemplate = z.infer<typeof mixingActivityTemplateSchema>;
