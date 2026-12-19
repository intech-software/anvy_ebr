import { z } from "zod";

const maxWeighingPhotos = 20;
const maxPhotoBytes = 20 * 1024 * 1024;
export const weighingPhotoFormats = "image/jpeg,image/png,image/webp";
const weighingPhotoLimits = "Chọn tối đa 20 ảnh, mỗi ảnh không vượt quá 20 MB.";

export const weighingPhotosSchema = z.array(z.object({
  id: z.int32().positive(),
  weighing_id: z.uuid(),
  created_at: z.iso.datetime(),
  photographer_name: z.string().nullable().default(null),
}));
export type WeighingPhoto = z.infer<typeof weighingPhotosSchema>[number];

export function validateWeighingPhotos(files: File[]) {
  if (!files.length) return "Hãy chụp hoặc chọn ít nhất một ảnh.";
  if (files.length > maxWeighingPhotos || files.some((file) => !file.size || file.size > maxPhotoBytes)) return weighingPhotoLimits;
  if (files.some((file) => file.type && !weighingPhotoFormats.split(",").includes(file.type))) {
    return "Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.";
  }
  return "";
}

export function weighingPhotosPath(orderId: number, materialId: number) {
  return `/${orderId}/materials/${materialId}/photos` as const;
}

const weighingUploadError = z.object({ message: z.string() });

export async function saveWeighingPhotos(orderId: number, materialId: number, data: FormData) {
  const response = await fetch(`/api/production-orders${weighingPhotosPath(orderId, materialId)}`, { method: "POST", body: data });
  if (response.status === 413) return { error: weighingPhotoLimits };
  if (response.status === 401) return { error: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." };
  if (response.status === 409) return { completed: true };
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) return { error: weighingUploadError.safeParse(payload).data?.message ?? "Không thể lưu ảnh cân. Vui lòng thử lại." };
  const result = weighingPhotosSchema.safeParse(payload);
  return result.success && result.data.length ? { photos: result.data } : { error: "Không thể xác nhận ảnh đã lưu." };
}
