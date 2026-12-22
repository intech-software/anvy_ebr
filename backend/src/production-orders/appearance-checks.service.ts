import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { AppearanceKind, AppearanceStatus, Prisma } from '@prisma/client';
import { writeAuditLog } from '../audit-logs/write-audit-log';
import { PrismaService } from '../prisma.service';
import {
  checkWritableProductionOrder,
  lockWritableProductionOrder,
} from './production-order-lock';
import { ProductionPhotoStorageService } from './production-photo-storage.service';

const checkNames: Record<AppearanceKind, string> = {
  DATE_PRINT: 'Theo dõi in date',
  TABLET: 'Hình thức viên nén',
  BLISTER: 'Hình thức vỉ',
  BAG: 'Cảm quan túi',
  BOTTLE: 'Cảm quan chai',
  AMPOULE: 'Cảm quan ống',
  FILM_COATED_TABLET: 'Cảm quan viên bao phim',
};

const packagingUnits: Partial<Record<AppearanceKind, string>> = {
  BLISTER: 'vỉ',
  BAG: 'túi',
  BOTTLE: 'chai',
  AMPOULE: 'ống',
};

const unitKeys = [
  'unit_1_result',
  'unit_2_result',
  'unit_3_result',
  'unit_4_result',
  'unit_5_result',
  'unit_6_result',
  'unit_7_result',
  'unit_8_result',
  'unit_9_result',
  'unit_10_result',
] as const;

type UnitResults = { unit_1_result: AppearanceStatus } & Partial<
  Record<(typeof unitKeys)[number], AppearanceStatus>
>;
type CheckInput =
  | { kind: 'DATE_PRINT'; status: AppearanceStatus }
  | { status: AppearanceStatus }
  | (UnitResults & { kind?: AppearanceKind; requirement?: string });

const checkSelect = {
  unit_1_result: true,
  unit_2_result: true,
  unit_3_result: true,
  unit_4_result: true,
  unit_5_result: true,
  unit_6_result: true,
  unit_7_result: true,
  unit_8_result: true,
  unit_9_result: true,
  unit_10_result: true,
  id: true,
  status: true,
  kind: true,
  requirement: true,
  checker_name: true,
  created_at: true,
  updated_at: true,
  photos: { select: { id: true }, orderBy: { id: 'asc' } },
} satisfies Prisma.ProductionOrderAppearanceChecksSelect;

@Injectable()
export class AppearanceChecksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: ProductionPhotoStorageService,
  ) {}

  async list(orderId: number) {
    const order = await this.prisma.productionOrders.findUnique({
      where: { id: orderId },
      select: {
        appearanceChecks: {
          select: checkSelect,
          orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
        },
      },
    });
    if (!order) throw new NotFoundException('Lệnh sản xuất không còn tồn tại.');
    return order.appearanceChecks;
  }

  async save(
    orderId: number,
    actorId: number,
    uploadId: string,
    input: CheckInput,
    files: Express.Multer.File[],
    checkId?: number,
  ) {
    if (files.length) await checkWritableProductionOrder(this.prisma, orderId);
    const persist = (keys: string[]) =>
      this.prisma.$transaction(
        async (tx) => {
          await lockWritableProductionOrder(tx, orderId);

          const previous = await tx.productionOrderAppearanceChecks.findUnique({
            where:
              checkId === undefined
                ? {
                    production_order_id_submission_id: {
                      production_order_id: orderId,
                      submission_id: uploadId,
                    },
                  }
                : { id: checkId, production_order_id: orderId },
            select: checkSelect,
          });
          if (checkId === undefined && previous)
            return { result: previous, usedUploads: false };
          if (checkId !== undefined && !previous)
            throw new NotFoundException(
              'Không tìm thấy lần kiểm tra hình thức trong lô này.',
            );

          if (previous && (previous.status !== null) !== 'status' in input)
            throw new BadRequestException('Không thể đổi mẫu kiểm tra đã lưu.');

          const kind =
            previous?.kind ?? ('kind' in input ? input.kind : undefined);
          if (!kind) throw new BadRequestException('Thiếu loại kiểm tra.');
          if (kind === 'DATE_PRINT') {
            if (!('status' in input))
              throw new BadRequestException('Vui lòng chọn kết quả in date.');
            if (!keys.length && !previous?.photos.length)
              throw new BadRequestException(
                'Vui lòng chụp ít nhất một ảnh in date.',
              );
          }
          if (
            kind === 'FILM_COATED_TABLET' &&
            ('status' in input ||
              unitKeys.some((key) => !(input[key] ?? previous?.[key])))
          ) {
            throw new BadRequestException(
              'Vui lòng đánh giá đủ 10 viên bao phim.',
            );
          }
          const packagingUnit = packagingUnits[kind];
          if (
            packagingUnit &&
            !('status' in input) &&
            unitKeys
              .slice(4)
              .some(
                (key) => input[key] !== undefined && previous?.[key] == null,
              )
          ) {
            throw new BadRequestException(
              `Mỗi lần kiểm tra ghi tối đa 4 ${packagingUnit}.`,
            );
          }

          let newPhotos = keys;
          if (
            previous &&
            keys.length &&
            (await tx.productionOrderAppearanceCheckPhotos.count({
              where: { appearance_check_id: previous.id, upload_id: uploadId },
            }))
          )
            newPhotos = [];

          if (
            previous &&
            !newPhotos.length &&
            ('status' in input
              ? previous.status === input.status
              : unitKeys.every(
                  (key) =>
                    input[key] === undefined || previous[key] === input[key],
                ))
          )
            return { result: previous, usedUploads: false };

          let id: number;
          if (previous) {
            id = previous.id;
            await tx.productionOrderAppearanceChecks.update({
              where: { id },
              data: input,
              select: { id: true },
            });
          } else {
            const checker = await tx.users.findUnique({
              where: { id: actorId },
              select: { name: true, username: true },
            });
            if (!checker) throw new UnauthorizedException();
            const check = await tx.productionOrderAppearanceChecks.create({
              data: {
                ...input,
                production_order_id: orderId,
                submission_id: uploadId,
                checker_id: actorId,
                checker_name: checker.name?.trim() || checker.username,
              },
              select: { id: true },
            });
            id = check.id;
          }

          for (const key of newPhotos) {
            await tx.productionOrderAppearanceCheckPhotos.create({
              data: {
                appearance_check_id: id,
                upload_id: uploadId,
                storage_key: key,
              },
              select: { id: true },
            });
          }
          await writeAuditLog(tx, {
            actorId,
            entityType: 'production_order_appearance_checks',
            entityId: id,
            entityName: checkNames[kind],
            action: previous ? 'UPDATE' : 'CREATE',
            oldValues: previous
              ? {
                  kind,
                  ...(previous.status !== null
                    ? { status: previous.status }
                    : Object.fromEntries(
                        unitKeys
                          .filter((key) => key in input)
                          .map((key) => [key, previous[key]]),
                      )),
                  photo_count: previous.photos.length,
                }
              : undefined,
            newValues: {
              kind,
              ...input,
              production_order_id: orderId,
              photo_count: (previous?.photos.length ?? 0) + newPhotos.length,
            },
          });
          const result =
            await tx.productionOrderAppearanceChecks.findUniqueOrThrow({
              where: { id },
              select: checkSelect,
            });
          return { result, usedUploads: newPhotos.length > 0 };
        },
        { timeout: 30_000 },
      );
    return this.storage.save(orderId, 'appearance', files, persist);
  }

  async getPhoto(
    orderId: number,
    checkId: number,
    photoId: number,
    thumbnail = false,
  ) {
    const photo =
      await this.prisma.productionOrderAppearanceCheckPhotos.findUnique({
        where: {
          id: photoId,
          appearance_check_id: checkId,
          appearanceCheck: { production_order_id: orderId },
        },
        select: { storage_key: true },
      });
    if (!photo)
      throw new NotFoundException('Không tìm thấy ảnh kiểm tra hình thức.');
    return this.storage.read(photo.storage_key, thumbnail);
  }
}
