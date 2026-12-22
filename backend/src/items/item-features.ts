import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { z } from 'zod';

const sections = {
  materials: 'Nguyên liệu',
  mixingRecords: 'Phiếu pha chế',
  hygieneChecks: 'Kiểm tra vệ sinh',
  appearanceChecks: 'Kiểm tra hình thức',
  equipmentParameters: 'Thông số thiết bị',
  dateChecks: 'Theo dõi in date',
};

const actions: [string, string, keyof typeof sections | null][] = [
  ['weigh', 'Chụp ảnh cân', 'materials'],
  ['hygiene', 'Kiểm tra vệ sinh', 'hygieneChecks'],
  ['mixing', 'Phiếu pha chế', 'mixingRecords'],
  ['TABLET_PRESS', 'Thông số dập viên', 'equipmentParameters'],
  ['TABLET', 'Kiểm tra hình thức viên nén', 'appearanceChecks'],
  ['FILM_COATER', 'Thông số máy bao phim', 'equipmentParameters'],
  ['FILM_COATED_TABLET', 'Cảm quan viên bao phim', 'appearanceChecks'],
  ['BLISTER_PACKER', 'Thông số máy ép vỉ', 'equipmentParameters'],
  ['BLISTER', 'Kiểm tra hình thức vỉ', 'appearanceChecks'],
  ['BAG_PACKER', 'Thông số máy đóng túi', 'equipmentParameters'],
  ['BAG', 'Kiểm tra cảm quan túi', 'appearanceChecks'],
  ['BOTTLE_PACKER', 'Thông số máy đóng chai', 'equipmentParameters'],
  ['BOTTLE', 'Kiểm tra cảm quan chai', 'appearanceChecks'],
  ['AMPOULE_PACKER', 'Thông số máy đóng ống', 'equipmentParameters'],
  ['AMPOULE', 'Kiểm tra cảm quan ống', 'appearanceChecks'],
  ['complete', 'Kết thúc sản xuất', null],
  ['download', 'Tải ảnh xuống', null],
  ['DATE_PRINT', 'Theo dõi in date', 'dateChecks'],
];

const setting = z.strictObject({
  enabled: z.boolean(),
  required: z.boolean(),
  order: z.int32().nonnegative(),
});
const settingsSchema = z.record(z.string(), setting);
export const featureMutation = z.union([
  z.strictObject({ sourceId: z.int32().positive() }),
  z.strictObject({ key: z.string(), ...setting.shape }),
]);
export type FeatureMutation = z.infer<typeof featureMutation>;

export function itemFeatures(raw: unknown) {
  const settings = settingsSchema.parse(raw ?? {});
  const buttons = actions.map(([key, label, section], index) => ({
    key,
    label,
    section,
    kind: 'action',
    ...(settings[key] ?? {
      enabled: true,
      required: false,
      order: (index + 1) * 10,
    }),
  }));
  const panels = Object.entries(sections).map(([key, label], index) => {
    const sources = buttons.filter((b) => b.section === key && b.enabled);
    return {
      key,
      label,
      section: null,
      kind: 'section',
      enabled: key === 'materials' || sources.length > 0,
      required: sources.some((b) => b.required),
      order: settings[key]?.order ?? (index + 1) * 10,
    };
  });
  return [...buttons, ...panels];
}

export function updateSetting(
  raw: unknown,
  input: Exclude<FeatureMutation, { sourceId: number }>,
) {
  const current = itemFeatures(raw).find((f) => f.key === input.key);
  if (
    !current ||
    (current.kind === 'section' &&
      (input.enabled !== current.enabled ||
        input.required !== current.required)) ||
    (current.kind === 'action' &&
      input.required &&
      (!input.enabled || !current.section))
  ) {
    throw new BadRequestException(
      'Cấu hình không hợp lệ. Vui lòng tải lại trang.',
    );
  }
  const { key, ...value } = input;
  return { ...settingsSchema.parse(raw ?? {}), [key]: value };
}

const snapshotSchema = z.object({
  version: z.literal(1),
  item_id: z.int32().positive(),
  captured_at: z.iso.datetime(),
  features: z
    .array(
      setting.extend({
        key: z.string(),
        label: z.string(),
        section: z.string().nullable(),
        kind: z.enum(['action', 'section']),
      }),
    )
    .nonempty(),
});

export function readFeatureSnapshot(raw: unknown, itemId: number) {
  // Older orders stored only overrides, or null before item settings existed.
  const legacy = settingsSchema.safeParse(raw ?? {});
  if (legacy.success) {
    return itemFeatures(legacy.data).filter(
      (f) => f.key !== 'DATE_PRINT' && f.key !== 'dateChecks',
    );
  }

  const snapshot = snapshotSchema.safeParse(raw);
  if (!snapshot.success || snapshot.data.item_id !== itemId) {
    throw new InternalServerErrorException(
      'Bản lưu tính năng của lệnh sản xuất không hợp lệ.',
    );
  }
  return snapshot.data.features;
}

export async function checkRequiredFeatures(
  tx: Prisma.TransactionClient,
  id: number,
  features: ReturnType<typeof itemFeatures>,
) {
  const required = features.filter(
    (f) => f.kind === 'action' && f.enabled && f.required,
  );
  if (!required.length) return;
  const order = await tx.productionOrders.findUniqueOrThrow({
    where: { id },
    select: {
      materials: {
        where: { weighingPhotos: { some: {} } },
        select: { id: true },
        take: 1,
      },
      hygieneChecks: { select: { id: true }, take: 1 },
      mixingRecords: { select: { id: true }, take: 1 },
      appearanceChecks: { select: { kind: true }, distinct: ['kind'] },
      equipmentParameters: {
        select: { equipment_type: true },
        distinct: ['equipment_type'],
      },
    },
  });
  const missing = required.filter(({ section, key }) => {
    if (section === 'appearanceChecks' || section === 'dateChecks')
      return !order.appearanceChecks.some((r) => r.kind === key);
    if (section === 'equipmentParameters')
      return !order.equipmentParameters.some((r) => r.equipment_type === key);
    return section && !order[section].length;
  });
  if (missing.length)
    throw new ConflictException(
      'Thiếu dữ liệu bắt buộc: ' + missing.map((f) => f.label).join(', '),
    );
}
