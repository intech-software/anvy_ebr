import { z } from "zod";

export const maxWeighingPhotos = 8;
const maxPhotoBytes = 6 * 1024 * 1024;
const maxUploadBytes = 20 * 1024 * 1024;
export const weighingPhotoFormats = "image/jpeg,image/png,image/webp";
export const weighingPhotoLimits = "Tối đa 8 ảnh mỗi lần lưu, 6 MB mỗi ảnh và 20 MB tổng cộng.";

export const weighingPhotosSchema = z.array(z.object({
  id: z.int32().positive(),
  weighing_id: z.uuid(),
  created_at: z.iso.datetime(),
}));
export type WeighingPhoto = z.infer<typeof weighingPhotosSchema>[number];

export function validateWeighingPhotos(files: File[]) {
  if (!files.length) return "Hãy chụp hoặc chọn ít nhất một ảnh.";
  if (files.length > maxWeighingPhotos || files.some((file) => !file.size || file.size > maxPhotoBytes) ||
    files.reduce((total, file) => total + file.size, 0) > maxUploadBytes) return weighingPhotoLimits;
  if (files.some((file) => file.type && !weighingPhotoFormats.split(",").includes(file.type))) {
    return "Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.";
  }
  return "";
}

export function weighingPhotosPath(orderId: number, materialId: number) {
  return `/${orderId}/materials/${materialId}/photos` as const;
}
