import { z } from "zod";

export const equipmentNames = {
  TABLET_PRESS: "Máy dập viên",
  BLISTER_PACKER: "Máy ép vỉ",
  FILM_COATER: "Máy bao phim",
} as const;
export const equipmentIdSchema = z.int32().positive();
export const equipmentParameterSchema = z.object({
  id: equipmentIdSchema,
  equipment_type: z.enum(["TABLET_PRESS", "BLISTER_PACKER", "FILM_COATER"]),
  parameters: z.string().nullable(),
  created_by_name: z.string(),
  created_at: z.iso.datetime(),
  photos: z.array(z.object({ id: equipmentIdSchema })),
});
export type EquipmentParameter = z.infer<typeof equipmentParameterSchema>;
export const equipmentParametersSchema = z.array(equipmentParameterSchema);

export function equipmentParametersPath(orderId: number) {
  return `/${orderId}/equipment-parameters` as const;
}
