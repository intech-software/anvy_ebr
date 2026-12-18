import { z } from 'zod';

const id = z.int32().positive();
const stageName = z.string().trim().min(1).max(255);

export const mixingStageOperation = z.discriminatedUnion('operation', [
  z.object({
    operation: z.literal('create'),
    stage_name: stageName,
    before_id: id.optional(),
    submission_id: z.uuid(),
  }),
  z.object({
    operation: z.literal('duplicate'),
    stage_id: id,
    submission_id: z.uuid(),
  }),
  z.object({
    operation: z.literal('update'),
    stage_id: id,
    stage_name: stageName,
    stage_order: id,
  }),
  z.object({
    operation: z.literal('move'),
    stage_id: id,
    target_id: id,
    direction: z.enum(['up', 'down']),
  }),
  z.object({ operation: z.literal('delete'), stage_id: id }),
]);

export type MixingStageOperation = z.infer<typeof mixingStageOperation>;

const stepName = z.string().trim().min(1).max(255);

export const mixingStageStepInput = z.object({
  submission_id: z.uuid(),
  step_name: stepName,
  step_order: id,
});

export const mixingStageStepMutation = z.discriminatedUnion('operation', [
  z.object({
    operation: z.literal('update'),
    step_id: id,
    step_name: stepName,
    step_order: id,
  }),
  z.object({
    operation: z.literal('duplicate'),
    step_id: id,
    submission_id: z.uuid(),
  }),
  z.object({
    operation: z.literal('move'),
    step_id: id,
    target_id: id,
    direction: z.enum(['up', 'down']),
  }),
  z.object({ operation: z.literal('delete'), step_id: id }),
]);

export type MixingStageStepOperation =
  | ({ operation: 'create' } & z.infer<typeof mixingStageStepInput>)
  | z.infer<typeof mixingStageStepMutation>;
