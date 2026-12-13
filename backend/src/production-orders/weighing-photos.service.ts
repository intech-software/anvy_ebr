import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { writeAuditLog } from '../audit-logs/write-audit-log';
import { PrismaService } from '../prisma.service';

import { ProductionPhotoStorageService } from './production-photo-storage.service';

const photoSummary = {
  id: true,
  weighing_id: true,
  created_at: true,
  photographer_name: true,
} satisfies Prisma.ProductionOrderWeighingPhotosSelect;

@Injectable()
export class WeighingPhotosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: ProductionPhotoStorageService,
  ) {}

  async list(orderId: number, materialId: number) {
    const material = await this.prisma.productionOrderMaterials.findUnique({
      where: { id: materialId, production_order_id: orderId },
      select: {
        weighingPhotos: {
          select: photoSummary,
          orderBy: [{ created_at: 'desc' }, { id: 'asc' }],
        },
      },
    });
    if (!material)
      throw new NotFoundException(
        'Không tìm thấy nguyên liệu trong lệnh sản xuất.',
      );
    return material.weighingPhotos;
  }

  async add(
    orderId: number,
    materialId: number,
    weighingId: string,
    photographerId: number,
    files: Express.Multer.File[],
  ) {
    if (!files.length)
      throw new BadRequestException('Hãy chọn ít nhất một ảnh cân.');
    const material = await this.prisma.productionOrderMaterials.findUnique({
      where: { id: materialId, production_order_id: orderId },
      select: { material_name: true },
    });
    if (!material)
      throw new NotFoundException(
        'Không tìm thấy nguyên liệu trong lệnh sản xuất.',
      );

    const createdAt = new Date();
    const persist = (keys: string[]) =>
      this.prisma.$transaction(
        async (tx) => {
          const [order] = await tx.$queryRaw<{ id: number }[]>`
          SELECT id FROM production_orders WHERE id = ${orderId} FOR UPDATE
        `;
          const [locked] = await tx.$queryRaw<{ id: number }[]>`
        SELECT id FROM production_order_materials WHERE id = ${materialId} AND production_order_id = ${orderId} FOR UPDATE
      `;
          if (!order || !locked)
            throw new NotFoundException('Nguyên liệu không còn tồn tại.');
          const photographer = await tx.users.findUnique({
            where: { id: photographerId },
            select: { name: true, username: true },
          });
          if (!photographer) throw new UnauthorizedException();

          // A retry from the same form should return the original weighing instead of creating another.
          const previous = await tx.productionOrderWeighingPhotos.findMany({
            where: { material_id: materialId, weighing_id: weighingId },
            select: photoSummary,
            orderBy: { id: 'asc' },
          });
          if (previous.length) return { result: previous, usedUploads: false };

          const result = await Promise.all(
            keys.map((key) =>
              tx.productionOrderWeighingPhotos.create({
                data: {
                  material_id: materialId,
                  weighing_id: weighingId,
                  created_at: createdAt,
                  photographer_id: photographerId,
                  photographer_name:
                    photographer.name?.trim() || photographer.username,
                  storage_key: key,
                },
                select: photoSummary,
              }),
            ),
          );
          const photoCount = await tx.productionOrderWeighingPhotos.count({
            where: { material_id: materialId },
          });
          await writeAuditLog(tx, {
            actorId: photographerId,
            entityType: 'production_order_materials',
            entityId: materialId,
            entityName: material.material_name,
            action: 'UPDATE',
            reason: 'Thêm ảnh cân',
            oldValues: { photo_count: photoCount - result.length },
            newValues: {
              production_order_id: orderId,
              photo_count: photoCount,
            },
          });
          return { result, usedUploads: true };
        },
        { timeout: 15_000 },
      );
    return this.storage.save(orderId, 'weighing', files, persist);
  }

  async get(
    orderId: number,
    materialId: number,
    photoId: number,
    thumbnail = false,
  ) {
    const photo = await this.prisma.productionOrderWeighingPhotos.findUnique({
      where: {
        id: photoId,
        material_id: materialId,
        material: { production_order_id: orderId },
      },
      select: { storage_key: true },
    });
    if (!photo)
      throw new NotFoundException('Không tìm thấy ảnh cân của nguyên liệu.');
    return this.storage.read(photo.storage_key, thumbnail);
  }

  async delete(
    orderId: number,
    materialId: number,
    photoId: number,
    actorId: number,
  ) {
    const key = await this.prisma.$transaction(async (tx) => {
      const [order] = await tx.$queryRaw<{ id: number }[]>`
        SELECT id FROM production_orders WHERE id = ${orderId} FOR UPDATE
      `;
      if (!order) throw new NotFoundException('Không tìm thấy lệnh sản xuất.');

      const photo = await tx.productionOrderWeighingPhotos.findUnique({
        where: {
          id: photoId,
          material_id: materialId,
          material: { production_order_id: orderId },
        },
        select: {
          storage_key: true,
          material: { select: { material_name: true } },
        },
      });
      if (!photo)
        throw new NotFoundException('Không tìm thấy ảnh cân của nguyên liệu.');

      await tx.productionOrderWeighingPhotos.delete({ where: { id: photoId } });
      const photoCount = await tx.productionOrderWeighingPhotos.count({
        where: { material_id: materialId },
      });
      await writeAuditLog(tx, {
        actorId,
        entityType: 'production_order_materials',
        entityId: materialId,
        entityName: photo.material.material_name,
        action: 'UPDATE',
        reason: 'Xóa ảnh cân',
        oldValues: { photo_count: photoCount + 1, photo_id: photoId },
        newValues: { production_order_id: orderId, photo_count: photoCount },
      });
      return photo.storage_key;
    });
    await this.storage.remove([key]);
  }
}
