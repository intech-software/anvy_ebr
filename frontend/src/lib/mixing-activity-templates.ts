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

export const mixingTemplateSourcesSchema = z.object({
  templates: z.array(mixingActivityTemplateSchema.extend({
    item: z.object({ item_code: z.string(), item_name: z.string(), item_type: z.enum(["BTP", "TP", "UNCLASSIFIED"]) }),
  })),
  hasMore: z.boolean(),
});
export type MixingTemplateSources = z.infer<typeof mixingTemplateSourcesSchema>;

const stepSchema = z.object({ id: z.int32().positive(), step_name: z.string(), step_order: z.int32().positive() });
const stageSchema = z.object({ id: z.int32().positive(), stage_name: z.string(), stage_order: z.int32().positive(), steps: z.array(stepSchema) });
export type MixingActivityStep = z.infer<typeof stepSchema>;
export type MixingActivityStage = z.infer<typeof stageSchema>;
export const mixingActivityTemplateDetailSchema = mixingActivityTemplateSchema.extend({ stages: z.array(stageSchema) });

export type MixingStageOperation =
  | { operation: "create"; stage_name: string; before_id?: number; submission_id: string }
  | { operation: "duplicate"; stage_id: number; submission_id: string }
  | { operation: "update"; stage_id: number; stage_name: string; stage_order: number }
  | { operation: "move"; stage_id: number; target_id: number; direction: "up" | "down" }
  | { operation: "delete"; stage_id: number };

export type MixingStageStepMutation =
  | { operation: "update"; step_id: number; step_name: string; step_order: number }
  | { operation: "duplicate"; step_id: number; submission_id: string }
  | { operation: "move"; step_id: number; target_id: number; direction: "up" | "down" }
  | { operation: "delete"; step_id: number };
