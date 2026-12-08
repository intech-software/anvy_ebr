import { z } from "zod";
import { mixingActivityTemplatesSchema } from "./mixing-activity-templates";

export const mixingRecordId = z.int32().positive();
const photo = z.object({ id: mixingRecordId, photographer_name: z.string(), created_at: z.iso.datetime().optional() });
const step = z.object({ id: mixingRecordId, step_name: z.string(), step_order: z.int32().positive(), photos: z.array(photo) });
const stage = z.object({ id: mixingRecordId, stage_name: z.string(), stage_order: z.int32().positive(), steps: z.array(step) });
export const mixingRecordSummary = z.object({
  id: mixingRecordId,
  template_version: z.int32().positive(),
  description: z.string(),
  creator_name: z.string(),
  created_at: z.iso.datetime(),
});
export const mixingRecordsListSchema = z.object({ records: z.array(mixingRecordSummary), templates: mixingActivityTemplatesSchema });
export const mixingRecordSchema = mixingRecordSummary.extend({
  stages: z.array(stage),
  completed_by_name: z.string().nullable().default(null),
  completed_at: z.iso.datetime().nullable().default(null),
});
export type MixingRecordsList = z.infer<typeof mixingRecordsListSchema>;
export type MixingRecord = z.infer<typeof mixingRecordSchema>;
export type MixingRecordStep = z.infer<typeof step>;

export function mixingRecordsPath(orderId: number) {
  return `/${orderId}/mixing-records` as const;
}

export function mixingStepPhotosPath(orderId: number, recordId: number, stepId: number) {
  return `${mixingRecordsPath(orderId)}/${recordId}/steps/${stepId}/photos` as const;
}

export async function saveMixingPhotos(path: string, data: FormData) {
  const response = await fetch(`/api/production-orders${path}`, { method: "POST", body: data });
  if (response.status === 413) return { error: "Chọn tối đa 20 ảnh, mỗi ảnh không vượt quá 20 MB." };
  if (response.status === 401) return { error: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." };
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) return { error: z.object({ message: z.string() }).safeParse(payload).data?.message ?? "Không thể lưu ảnh pha chế." };
  const photos = z.array(photo).min(1).safeParse(payload).data;
  return photos ? { photos } : { error: "Không thể xác nhận ảnh đã lưu." };
}
