import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { writeAuditLog } from '../audit-logs/write-audit-log';
import { PrismaService } from '../prisma.service';
import { ProductionPhotoStorageService } from './production-photo-storage.service';

const summary = {
  id: true,
  template_version: true,
  description: true,
  creator_name: true,
  created_at: true,
} satisfies Prisma.ProductionOrderMixingRecordsSelect;
const photoSummary = {
  id: true,
  photographer_name: true,
  created_at: true,
} satisfies Prisma.ProductionOrderMixingStepPhotosSelect;
const completion = {
  completed_by_name: true,
  completed_at: true,
} satisfies Prisma.ProductionOrderMixingRecordsSelect;

@Injectable()
export class MixingRecordsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: ProductionPhotoStorageService,
  ) {}

  async list(orderId: number) {
    const order = await this.prisma.productionOrders.findUnique({
      where: { id: orderId },
      select: {
        mixingRecords: { orderBy: { id: 'desc' }, select: summary },
        item: {
          select: {
            mixingActivityTemplates: {
              select: {
                id: true,
                version: true,
                description: true,
                batch_size: true,
                unit_of_measure: true,
              },
              orderBy: [{ version: 'desc' }, { id: 'desc' }],
            },
          },
        },
      },
    });
    if (!order) throw new NotFoundException('Lệnh sản xuất không còn tồn tại.');
    return {
      records: order.mixingRecords,
      templates: order.item.mixingActivityTemplates,
    };
  }

  async get(orderId: number, recordId: number) {
    const record = await this.prisma.productionOrderMixingRecords.findUnique({
      where: { id: recordId, production_order_id: orderId },
      select: {
        ...summary,
        ...completion,
        stages: {
          orderBy: { stage_order: 'asc' },
          select: {
            id: true,
            stage_name: true,
            stage_order: true,
            steps: {
              orderBy: { step_order: 'asc' },
              select: {
                id: true,
                step_name: true,
                step_order: true,
                photos: { orderBy: { id: 'asc' }, select: photoSummary },
              },
            },
          },
        },
      },
    });
    if (!record)
      throw new NotFoundException('Không tìm thấy phiếu pha chế trong lô này.');
    return record;
  }

  async create(
    orderId: number,
    templateId: number,
    submissionId: string,
    actorId: number,
  ) {
    return this.prisma.$transaction(
      async (tx) => {
        const order = await this.lockOrder(tx, orderId);
        const previous = await tx.productionOrderMixingRecords.findUnique({
          where: {
            production_order_id_submission_id: {
              production_order_id: orderId,
              submission_id: submissionId,
            },
          },
          select: summary,
        });
        if (previous) return previous;

        const [locked] = await tx.$queryRaw<{ id: number }[]>`
        SELECT id FROM mixing_activity_templates WHERE id = ${templateId} AND item_id = ${order.item_id} FOR UPDATE
      `;
        if (!locked)
          throw new NotFoundException(
            'Không tìm thấy biểu mẫu pha chế của sản phẩm này.',
          );
        const template = await tx.mixingActivityTemplates.findUniqueOrThrow({
          where: { id: templateId },
          select: {
            version: true,
            description: true,
            stages: {
              select: {
                stage_name: true,
                stage_order: true,
                steps: { select: { step_name: true, step_order: true } },
              },
            },
          },
        });
        const record = await tx.productionOrderMixingRecords.create({
          data: {
            production_order_id: orderId,
            submission_id: submissionId,
            source_template_id: templateId,
            template_version: template.version,
            description: template.description,
            creator_name: await this.userName(tx, actorId),
            stages: {
              create: template.stages.map(({ steps, ...stage }) => ({
                ...stage,
                steps: { create: steps },
              })),
            },
          },
          select: summary,
        });
        await writeAuditLog(tx, {
          actorId,
          entityType: 'production_order_mixing_records',
          entityId: record.id,
          entityName: order.batch_number,
          action: 'CREATE',
          newValues: {
            production_order_id: orderId,
            template_id: templateId,
            template_version: template.version,
          },
        });
        return record;
      },
      { timeout: 30_000 },
    );
  }

  async delete(orderId: number, recordId: number, actorId: number) {
    const keys = await this.prisma.$transaction(async (tx) => {
      const order = await this.lockOrder(tx, orderId);
      const record = await tx.productionOrderMixingRecords.findUnique({
        where: { id: recordId, production_order_id: orderId },
        select: { ...summary, ...completion },
      });
      if (!record)
        throw new NotFoundException(
          'Không tìm thấy phiếu pha chế trong lô này.',
        );

      const photos = await tx.productionOrderMixingStepPhotos.findMany({
        where: { step: { stage: { record_id: recordId } } },
        select: { storage_key: true },
      });
      await tx.productionOrderMixingRecords.delete({ where: { id: recordId } });
      await writeAuditLog(tx, {
        actorId,
        entityType: 'production_order_mixing_records',
        entityId: recordId,
        entityName: order.batch_number,
        action: 'DELETE',
        oldValues: {
          ...record,
          production_order_id: orderId,
          created_at: record.created_at.toISOString(),
          completed_at: record.completed_at?.toISOString() ?? null,
          photo_count: photos.length,
        },
      });
      return photos.map(({ storage_key }) => storage_key);
    });
    await this.storage.remove(keys);
  }

  async complete(orderId: number, recordId: number, actorId: number) {
    await this.prisma.$transaction(async (tx) => {
      const order = await this.lockOrder(tx, orderId);
      const record = await tx.productionOrderMixingRecords.findUnique({
        where: { id: recordId, production_order_id: orderId },
        select: completion,
      });
      if (!record)
        throw new NotFoundException(
          'Không tìm thấy phiếu pha chế trong lô này.',
        );
      if (record.completed_at) return;
      const completed_at = new Date();
      const completed_by_name = await this.userName(tx, actorId);
      await tx.productionOrderMixingRecords.update({
        where: { id: recordId },
        data: { completed_at, completed_by_id: actorId, completed_by_name },
      });
      await writeAuditLog(tx, {
        actorId,
        entityType: 'production_order_mixing_records',
        entityId: recordId,
        entityName: order.batch_number,
        action: 'UPDATE',
        reason: 'Hoàn thành giai đoạn pha chế',
        newValues: {
          production_order_id: orderId,
          completed_at: completed_at.toISOString(),
          completed_by_id: actorId,
          completed_by_name,
        },
      });
    });
  }

  async addPhotos(
    orderId: number,
    recordId: number,
    stepId: number,
    uploadId: string,
    actorId: number,
    files: Express.Multer.File[],
  ) {
    if (!files.length)
      throw new BadRequestException('Hãy chọn ít nhất một ảnh.');
    const scope = {
      id: stepId,
      stage: { record_id: recordId, record: { production_order_id: orderId } },
    };
    const where = { step_id: stepId, upload_id: uploadId };
    const previous = await this.prisma.productionOrderMixingStepPhotos.findMany(
      {
        where: { ...where, step: scope },
        select: photoSummary,
        orderBy: { id: 'asc' },
      },
    );
    if (previous.length) return previous;
    await this.requireOpenStep(this.prisma, scope);
    const persist = (keys: string[]) =>
      this.prisma.$transaction(async (tx) => {
        await this.lockOrder(tx, orderId);
        const previous = await tx.productionOrderMixingStepPhotos.findMany({
          where,
          select: photoSummary,
          orderBy: { id: 'asc' },
        });
        if (previous.length) return { result: previous, usedUploads: false };
        const step = await this.requireOpenStep(tx, scope);
        const photographer_name = await this.userName(tx, actorId);
        await tx.productionOrderMixingStepPhotos.createMany({
          data: keys.map((storage_key) => ({
            ...where,
            storage_key,
            photographer_name,
          })),
        });
        const result = await tx.productionOrderMixingStepPhotos.findMany({
          where,
          select: photoSummary,
          orderBy: { id: 'asc' },
        });
        const photoCount = await tx.productionOrderMixingStepPhotos.count({
          where: { step_id: stepId },
        });
        await writeAuditLog(tx, {
          actorId,
          entityType: 'production_order_mixing_records',
          entityId: recordId,
          entityName: step.step_name,
          action: 'UPDATE',
          reason: 'Thêm ảnh bước pha chế',
          oldValues: { photo_count: photoCount - result.length },
          newValues: { production_order_id: orderId, photo_count: photoCount },
        });
        return { result, usedUploads: true };
      });
    return this.storage.save(orderId, 'mixing', files, persist);
  }

  private async requireOpenStep(
    tx: Prisma.TransactionClient,
    scope: Prisma.ProductionOrderMixingStepsWhereUniqueInput,
  ) {
    const step = await tx.productionOrderMixingSteps.findUnique({
      where: scope,
      select: {
        step_name: true,
        stage: { select: { record: { select: { completed_at: true } } } },
      },
    });
    if (!step)
      throw new NotFoundException(
        'Không tìm thấy bước pha chế trong phiếu này.',
      );
    if (step.stage.record.completed_at)
      throw new ConflictException('Phiếu pha chế đã hoàn thành.');
    return step;
  }

  async getPhoto(
    orderId: number,
    recordId: number,
    stepId: number,
    photoId: number,
    thumbnail: boolean,
  ) {
    const photo = await this.prisma.productionOrderMixingStepPhotos.findUnique({
      where: {
        id: photoId,
        step_id: stepId,
        step: {
          stage: {
            record_id: recordId,
            record: { production_order_id: orderId },
          },
        },
      },
      select: { storage_key: true },
    });
    if (!photo) throw new NotFoundException('Không tìm thấy ảnh pha chế.');
    return this.storage.read(photo.storage_key, thumbnail);
  }

  private async lockOrder(tx: Prisma.TransactionClient, orderId: number) {
    const [order] = await tx.$queryRaw<
      { item_id: number; batch_number: string }[]
    >`
      SELECT item_id, batch_number FROM production_orders WHERE id = ${orderId} FOR UPDATE
    `;
    if (!order) throw new NotFoundException('Lệnh sản xuất không còn tồn tại.');
    return order;
  }

  private async userName(tx: Prisma.TransactionClient, actorId: number) {
    const user = await tx.users.findUnique({
      where: { id: actorId },
      select: { name: true, username: true },
    });
    if (!user) throw new UnauthorizedException();
    return user.name?.trim() || user.username;
  }
}
