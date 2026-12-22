import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { EquipmentType, Prisma } from '@prisma/client';
import { writeAuditLog } from '../audit-logs/write-audit-log';
import { PrismaService } from '../prisma.service';
import {
  checkWritableProductionOrder,
  lockWritableProductionOrder,
} from './production-order-lock';
import { ProductionPhotoStorageService } from './production-photo-storage.service';

const equipmentNames: Record<EquipmentType, string> = {
  TABLET_PRESS: 'Máy dập viên',
  BLISTER_PACKER: 'Máy ép vỉ',
  FILM_COATER: 'Máy bao phim',
  BAG_PACKER: 'Máy đóng túi',
  BOTTLE_PACKER: 'Máy đóng chai',
  AMPOULE_PACKER: 'Máy đóng ống',
};

const recordSelect = {
  id: true,
  equipment_type: true,
  parameters: true,
  created_by_name: true,
  created_at: true,
  photos: { select: { id: true }, orderBy: { id: 'asc' } },
} satisfies Prisma.ProductionOrderEquipmentParametersSelect;

@Injectable()
export class EquipmentParametersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: ProductionPhotoStorageService,
  ) {}

  async list(orderId: number) {
    const order = await this.prisma.productionOrders.findUnique({
      where: { id: orderId },
      select: {
        equipmentParameters: {
          select: recordSelect,
          orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
        },
      },
    });
    if (!order) throw new NotFoundException('Lệnh sản xuất không còn tồn tại.');
    return order.equipmentParameters;
  }

  async save(
    orderId: number,
    actorId: number,
    submissionId: string,
    equipmentType: EquipmentType,
    parameters: string | null,
    files: Express.Multer.File[],
  ) {
    if (files.length) await checkWritableProductionOrder(this.prisma, orderId);
    return this.storage.save(orderId, 'equipment', files, (keys) =>
      this.prisma.$transaction(
        async (tx) => {
          await lockWritableProductionOrder(tx, orderId);
          const previous =
            await tx.productionOrderEquipmentParameters.findUnique({
              where: {
                production_order_id_submission_id: {
                  production_order_id: orderId,
                  submission_id: submissionId,
                },
              },
              select: recordSelect,
            });
          if (previous) return { result: previous, usedUploads: false };
          const actor = await tx.users.findUnique({
            where: { id: actorId },
            select: { name: true, username: true },
          });
          if (!actor) throw new UnauthorizedException();
          const values = {
            production_order_id: orderId,
            equipment_type: equipmentType,
            parameters,
          };
          const result = await tx.productionOrderEquipmentParameters.create({
            data: {
              ...values,
              submission_id: submissionId,
              created_by_id: actorId,
              created_by_name: actor.name?.trim() || actor.username,
              photos: { create: keys.map((storage_key) => ({ storage_key })) },
            },
            select: recordSelect,
          });
          await writeAuditLog(tx, {
            actorId,
            entityType: 'production_order_equipment_parameters',
            entityId: result.id,
            entityName: equipmentNames[equipmentType],
            action: 'CREATE',
            newValues: { ...values, photo_count: keys.length },
          });
          return { result, usedUploads: keys.length > 0 };
        },
        { timeout: 30000 },
      ),
    );
  }

  async getPhoto(
    orderId: number,
    recordId: number,
    photoId: number,
    thumbnail = false,
  ) {
    const photo =
      await this.prisma.productionOrderEquipmentParameterPhotos.findUnique({
        where: {
          id: photoId,
          equipment_parameter_id: recordId,
          equipmentParameter: { production_order_id: orderId },
        },
        select: { storage_key: true },
      });
    if (!photo)
      throw new NotFoundException('Không tìm thấy ảnh thông số thiết bị.');
    return this.storage.read(photo.storage_key, thumbnail);
  }
}
