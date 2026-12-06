import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type {
  HygieneCleaningType,
  HygieneStatus,
  Prisma,
} from '@prisma/client';
import { writeAuditLog } from '../audit-logs/write-audit-log';
import { PrismaService } from '../prisma.service';
import { normalizeProductionPhotos } from './production-photo-upload';

type CheckInput = {
  object_name: string;
  cleaning_type: HygieneCleaningType;
  status: HygieneStatus;
};

const checkSelect = {
  id: true,
  object_name: true,
  cleaning_type: true,
  status: true,
  checker_name: true,
  created_at: true,
  updated_at: true,
  photos: { select: { id: true }, orderBy: { id: 'asc' } },
} satisfies Prisma.ProductionOrderHygieneChecksSelect;

@Injectable()
export class HygieneChecksService {
  constructor(private readonly prisma: PrismaService) {}

  async list(orderId: number) {
    const order = await this.prisma.productionOrders.findUnique({
      where: { id: orderId },
      select: {
        hygieneChecks: {
          select: checkSelect,
          orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
        },
      },
    });
    if (!order) throw new NotFoundException('Lệnh sản xuất không còn tồn tại.');
    return order.hygieneChecks;
  }

  async save(
    orderId: number,
    actorId: number,
    uploadId: string,
    input: CheckInput,
    files: Express.Multer.File[],
    checkId?: number,
  ) {
    const photos = await normalizeProductionPhotos(files);
    return this.prisma.$transaction(
      async (tx) => {
        const [order] = await tx.$queryRaw<
          { id: number }[]
        >`SELECT id FROM production_orders WHERE id = ${orderId} FOR UPDATE`;
        if (!order)
          throw new NotFoundException('Lệnh sản xuất không còn tồn tại.');

        const previous = await tx.productionOrderHygieneChecks.findUnique({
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
        if (checkId === undefined && previous) return previous;
        if (checkId !== undefined && !previous)
          throw new NotFoundException(
            'Không tìm thấy lần kiểm tra vệ sinh trong lô này.',
          );

        let newPhotos = photos;
        if (
          previous &&
          photos.length &&
          (await tx.productionOrderHygieneCheckPhotos.count({
            where: { hygiene_check_id: previous.id, upload_id: uploadId },
          }))
        )
          newPhotos = [];

        if (
          previous &&
          !newPhotos.length &&
          previous.object_name === input.object_name &&
          previous.cleaning_type === input.cleaning_type &&
          previous.status === input.status
        )
          return previous;

        let id: number;
        if (previous) {
          id = previous.id;
          await tx.productionOrderHygieneChecks.update({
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
          const check = await tx.productionOrderHygieneChecks.create({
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

        for (const photo of newPhotos) {
          await tx.productionOrderHygieneCheckPhotos.create({
            data: {
              hygiene_check_id: id,
              upload_id: uploadId,
              photo_data: photo,
            },
            select: { id: true },
          });
        }
        await writeAuditLog(tx, {
          actorId,
          entityType: 'production_order_hygiene_checks',
          entityId: id,
          entityName: input.object_name,
          action: previous ? 'UPDATE' : 'CREATE',
          oldValues: previous
            ? {
                object_name: previous.object_name,
                cleaning_type: previous.cleaning_type,
                status: previous.status,
                photo_count: previous.photos.length,
              }
            : undefined,
          newValues: {
            ...input,
            photo_count: (previous?.photos.length ?? 0) + newPhotos.length,
          },
        });
        return tx.productionOrderHygieneChecks.findUniqueOrThrow({
          where: { id },
          select: checkSelect,
        });
      },
      { timeout: 30_000 },
    );
  }

  async getPhoto(orderId: number, checkId: number, photoId: number) {
    const photo =
      await this.prisma.productionOrderHygieneCheckPhotos.findUnique({
        where: {
          id: photoId,
          hygiene_check_id: checkId,
          hygieneCheck: { production_order_id: orderId },
        },
        select: { photo_data: true },
      });
    if (!photo)
      throw new NotFoundException('Không tìm thấy ảnh kiểm tra vệ sinh.');
    return photo.photo_data;
  }
}
