import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, type Items } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { writeAuditLog } from '../audit-logs/write-audit-log';
import { PrismaService } from '../prisma.service';
import {
  itemFeatures,
  updateSetting,
  type FeatureMutation,
} from './item-features';
import type { ItemWorkbookPreviewRow, ItemWorkbookRow } from './items-workbook';
import type {
  CopyMixingActivityTemplateInput,
  MixingActivityTemplateInput,
} from './mixing-activity-template.schema';
import type {
  MixingStageOperation,
  MixingStageStepOperation,
} from './mixing-activity-stage.schema';

export const itemPageSize = 50;
const mixingActivityTemplateSummary = {
  id: true,
  version: true,
  batch_size: true,
  unit_of_measure: true,
  description: true,
} satisfies Prisma.MixingActivityTemplatesSelect;

const mixingStageSelect = {
  id: true,
  stage_name: true,
  stage_order: true,
} satisfies Prisma.MixingActivityTemplateStagesSelect;
type MixingStage = Prisma.MixingActivityTemplateStagesGetPayload<{
  select: typeof mixingStageSelect;
}>;

const mixingStepSelect = {
  id: true,
  step_name: true,
  step_order: true,
} satisfies Prisma.MixingActivityTemplateStageStepsSelect;

function scalePlaceholders(value: string, factor: Prisma.Decimal | null) {
  if (!factor) return value;
  return value.replace(
    /\{\{\s*(-?\d+(?:[.,]\d+)?)\s*\}\}/g,
    (_, raw: string) => {
      const scaled = new Prisma.Decimal(raw.replace(',', '.'))
        .mul(factor)
        .toFixed();
      return `{{${raw.includes(',') ? scaled.replace('.', ',') : scaled}}}`;
    },
  );
}

function validateItemId(id: number) {
  if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) {
    throw new NotFoundException('Item not found');
  }
}

@Injectable()
export class ItemsService {
  constructor(private readonly prisma: PrismaService) {}

  async list({
    codePrefix,
    q,
    name = '',
    unit,
    page,
  }: {
    codePrefix?: string;
    q: string;
    name?: string;
    unit: string;
    page: number;
  }) {
    const keyword = q.replace(/[\\%_]/g, '\\$&');
    const nameFilter = name.replace(/[\\%_]/g, '\\$&');
    const unitFilter = unit.replace(/[\\%_]/g, '\\$&');
    const items = await this.prisma.items.findMany({
      where: {
        item_code: codePrefix ? { startsWith: codePrefix } : undefined,
        OR: keyword
          ? [
              { item_code: { contains: keyword } },
              { item_name: { contains: keyword } },
            ]
          : undefined,
        item_name: nameFilter ? { contains: nameFilter } : undefined,
        unit: unitFilter ? { contains: unitFilter } : undefined,
      },
      orderBy: [{ item_code: 'asc' }, { id: 'asc' }],
      skip: (page - 1) * itemPageSize,
      take: itemPageSize + 1,
    });
    return {
      items: items.slice(0, itemPageSize),
      hasMore: items.length > itemPageSize,
    };
  }

  async get(id: number) {
    validateItemId(id);
    const item = await this.prisma.items.findUnique({
      where: { id },
      include: { featureConfig: true },
    });
    if (!item) throw new NotFoundException('Item not found');
    const { featureConfig, ...fields } = item;
    return { ...fields, features: itemFeatures(featureConfig?.settings) };
  }

  async changeFeatures(id: number, actorId: number, input: FeatureMutation) {
    validateItemId(id);
    return this.prisma.$transaction(async (tx) => {
      const item = await this.lockItem(tx, id);
      const previous = await tx.itemFeatureConfig.findUnique({
        where: { item_id: id },
      });
      let settings: Prisma.InputJsonValue;
      if ('sourceId' in input) {
        if (input.sourceId === id)
          throw new BadRequestException('Hãy chọn mã hàng khác.');
        const source = await tx.items.findUnique({
          where: { id: input.sourceId },
          select: { featureConfig: true },
        });
        if (!source)
          throw new NotFoundException('Không tìm thấy mã hàng nguồn.');
        settings = source.featureConfig?.settings ?? {};
      } else {
        settings = updateSetting(previous?.settings, input);
      }
      await tx.itemFeatureConfig.upsert({
        where: { item_id: id },
        create: { item_id: id, settings },
        update: { settings },
      });
      await writeAuditLog(tx, {
        actorId,
        entityType: 'items',
        entityId: id,
        entityName: item.item_name,
        action: 'UPDATE',
        oldValues: { features: previous?.settings ?? {} },
        newValues: { features: settings },
      });
      return itemFeatures(settings);
    });
  }

  async listMixingActivityTemplates(id: number) {
    validateItemId(id);
    const item = await this.prisma.items.findUnique({
      where: { id },
      select: {
        mixingActivityTemplates: {
          orderBy: [{ version: 'desc' }, { id: 'desc' }],
          select: mixingActivityTemplateSummary,
        },
      },
    });
    if (!item) throw new NotFoundException('Item not found');
    return item.mixingActivityTemplates;
  }

  async listMixingTemplateSources(q: string, page: number) {
    const keyword = q.replace(/[\\%_]/g, '\\$&');
    const version = Number(q);
    const rows = await this.prisma.mixingActivityTemplates.findMany({
      where: keyword
        ? {
            OR: [
              { item: { item_code: { contains: keyword } } },
              { item: { item_name: { contains: keyword } } },
              { description: { contains: keyword } },
              ...(Number.isInteger(version) &&
              version > 0 &&
              version <= 2_147_483_647
                ? [{ version }]
                : []),
            ],
          }
        : undefined,
      select: {
        ...mixingActivityTemplateSummary,
        item: { select: { item_code: true, item_name: true } },
      },
      orderBy: [
        { item: { item_code: 'asc' } },
        { version: 'desc' },
        { id: 'desc' },
      ],
      skip: (page - 1) * itemPageSize,
      take: itemPageSize + 1,
    });
    return {
      templates: rows.slice(0, itemPageSize),
      hasMore: rows.length > itemPageSize,
    };
  }

  async copyMixingActivityTemplate(
    id: number,
    actorId: number,
    input: CopyMixingActivityTemplateInput,
  ) {
    validateItemId(id);
    return this.prisma.$transaction(
      async (tx) => {
        const item = await this.lockItem(tx, id);
        const existing = await tx.mixingActivityTemplates.findUnique({
          where: {
            item_id_submission_id: {
              item_id: id,
              submission_id: input.submission_id,
            },
          },
          select: mixingActivityTemplateSummary,
        });
        if (existing) return existing;

        const [locked] = await tx.$queryRaw<{ id: number }[]>`
        SELECT id FROM mixing_activity_templates WHERE id = ${input.source_template_id} FOR UPDATE
      `;
        if (!locked)
          throw new NotFoundException('Không tìm thấy biểu mẫu nguồn.');
        const source = await tx.mixingActivityTemplates.findUniqueOrThrow({
          where: { id: locked.id },
          select: {
            ...mixingActivityTemplateSummary,
            item_id: true,
            stages: {
              select: {
                stage_name: true,
                stage_order: true,
                steps: { select: { step_name: true, step_order: true } },
              },
            },
          },
        });
        let version = input.version;
        if (version === undefined) {
          const { _max } = await tx.mixingActivityTemplates.aggregate({
            where: { item_id: id },
            _max: { version: true },
          });
          version = (_max.version ?? 0) + 1;
          if (version > 2_147_483_647)
            throw new ConflictException(
              'Đã đạt phiên bản tối đa. Hãy chọn phiên bản cho bản sao.',
            );
        }
        const batch_size =
          input.batch_size === undefined
            ? source.batch_size
            : new Prisma.Decimal(input.batch_size);
        const unit_of_measure = input.unit_of_measure ?? source.unit_of_measure;
        const factor =
          source.item_id === id &&
          unit_of_measure === source.unit_of_measure &&
          source.batch_size.gt(0) &&
          !batch_size.eq(source.batch_size)
            ? batch_size.div(source.batch_size)
            : null;
        const description = scalePlaceholders(
          input.description ?? source.description,
          factor,
        );
        const stages = source.stages.map((stage) => ({
          stage_name: scalePlaceholders(stage.stage_name, factor),
          stage_order: stage.stage_order,
          submission_id: randomUUID(),
          steps: {
            create: stage.steps.map((step) => ({
              step_name: scalePlaceholders(step.step_name, factor),
              step_order: step.step_order,
              submission_id: randomUUID(),
            })),
          },
        }));
        if (
          description.length > 2000 ||
          stages.some(
            (stage) =>
              stage.stage_name.length > 255 ||
              stage.steps.create.some((step) => step.step_name.length > 255),
          )
        )
          throw new BadRequestException(
            'Nội dung sau khi đổi cỡ lô vượt số ký tự cho phép.',
          );
        const template = await tx.mixingActivityTemplates.create({
          data: {
            item_id: id,
            submission_id: input.submission_id,
            version,
            batch_size,
            unit_of_measure,
            description,
            stages: { create: stages },
          },
          select: mixingActivityTemplateSummary,
        });
        await writeAuditLog(tx, {
          actorId,
          entityType: 'mixing_activity_templates',
          entityId: template.id,
          entityName: item.item_code,
          action: 'CREATE',
          newValues: {
            source_template_id: source.id,
            item_id: id,
            version,
            batch_size: batch_size.toString(),
            unit_of_measure,
            description,
          },
        });
        return template;
      },
      { timeout: 30_000 },
    );
  }

  async createMixingActivityTemplate(
    id: number,
    actorId: number,
    input: MixingActivityTemplateInput,
  ) {
    validateItemId(id);
    return this.prisma.$transaction(async (tx) => {
      const item = await this.lockItem(tx, id);
      const previous = await tx.mixingActivityTemplates.findUnique({
        where: {
          item_id_submission_id: {
            item_id: id,
            submission_id: input.submission_id,
          },
        },
        select: mixingActivityTemplateSummary,
      });
      if (previous) return previous;
      const template = await tx.mixingActivityTemplates.create({
        data: { ...input, item_id: id },
        select: mixingActivityTemplateSummary,
      });
      await writeAuditLog(tx, {
        actorId,
        entityType: 'mixing_activity_templates',
        entityId: template.id,
        entityName: item.item_code,
        action: 'CREATE',
        newValues: {
          item_id: id,
          version: template.version,
          batch_size: template.batch_size.toString(),
          unit_of_measure: template.unit_of_measure,
          description: template.description,
        },
      });
      return template;
    });
  }

  async getMixingActivityTemplate(itemId: number, templateId: number) {
    validateItemId(itemId);
    validateItemId(templateId);
    const template = await this.prisma.mixingActivityTemplates.findUnique({
      where: { id: templateId, item_id: itemId },
      select: {
        ...mixingActivityTemplateSummary,
        stages: {
          orderBy: { stage_order: 'asc' },
          select: {
            ...mixingStageSelect,
            steps: { orderBy: { step_order: 'asc' }, select: mixingStepSelect },
          },
        },
      },
    });
    if (!template)
      throw new NotFoundException('Không tìm thấy biểu mẫu pha chế.');
    return template;
  }

  async deleteMixingActivityTemplate(
    itemId: number,
    templateId: number,
    actorId: number,
  ) {
    validateItemId(itemId);
    validateItemId(templateId);
    await this.prisma.$transaction(async (tx) => {
      const item = await this.lockItem(tx, itemId);
      await this.lockMixingTemplate(tx, itemId, templateId);
      const template = await tx.mixingActivityTemplates.delete({
        where: { id: templateId, item_id: itemId },
        select: mixingActivityTemplateSummary,
      });
      await writeAuditLog(tx, {
        actorId,
        entityType: 'mixing_activity_templates',
        entityId: templateId,
        entityName: item.item_code,
        action: 'DELETE',
        oldValues: {
          item_id: itemId,
          version: template.version,
          batch_size: template.batch_size.toString(),
          unit_of_measure: template.unit_of_measure,
          description: template.description,
        },
      });
    });
  }

  async changeMixingStage(
    itemId: number,
    templateId: number,
    actorId: number,
    data: MixingStageOperation,
  ) {
    validateItemId(itemId);
    validateItemId(templateId);
    await this.prisma.$transaction(async (tx) => {
      await this.lockMixingTemplate(tx, itemId, templateId);

      if ('submission_id' in data) {
        const existing = await tx.mixingActivityTemplateStages.findUnique({
          where: {
            template_id_submission_id: {
              template_id: templateId,
              submission_id: data.submission_id,
            },
          },
          select: { id: true },
        });
        if (existing) return;
      }

      const stages = await tx.mixingActivityTemplateStages.findMany({
        where: { template_id: templateId },
        orderBy: { stage_order: 'asc' },
        select: mixingStageSelect,
      });
      const findIndex = (id: number) => {
        const index = stages.findIndex((stage) => stage.id === id);
        if (index < 0)
          throw new NotFoundException(
            'Không tìm thấy giai đoạn trong biểu mẫu này.',
          );
        return index;
      };
      const index = data.operation === 'create' ? -1 : findIndex(data.stage_id);
      const previous = stages[index];
      let stage: MixingStage;
      let position: number;
      if (data.operation === 'create' || data.operation === 'duplicate') {
        position =
          data.operation === 'duplicate'
            ? index + 1
            : data.before_id === undefined
              ? stages.length
              : findIndex(data.before_id);
        stage = await tx.mixingActivityTemplateStages.create({
          data: {
            template_id: templateId,
            submission_id: data.submission_id,
            stage_name:
              data.operation === 'create'
                ? data.stage_name
                : previous.stage_name,
            stage_order: stages.length + 1,
          },
          select: mixingStageSelect,
        });
        if (data.operation === 'duplicate') {
          const steps = await tx.mixingActivityTemplateStageSteps.findMany({
            where: { stage_id: previous.id },
            select: { step_name: true, step_order: true },
          });
          if (steps.length)
            await tx.mixingActivityTemplateStageSteps.createMany({
              data: steps.map((step) => ({
                ...step,
                stage_id: stage.id,
                submission_id: randomUUID(),
              })),
            });
        }
      } else {
        stage = previous;
        if (data.operation === 'delete') {
          await tx.mixingActivityTemplateStages.delete({
            where: { id: stage.id },
          });
          position = -1;
        } else if (data.operation === 'move') {
          position = findIndex(data.target_id);
          if (position === index) return;
          if (Math.abs(position - index) !== 1)
            throw new ConflictException(
              'Thứ tự giai đoạn đã thay đổi. Vui lòng tải lại biểu mẫu.',
            );
          if (position < index !== (data.direction === 'up')) return;
        } else {
          position = data.stage_order - 1;
          if (position >= stages.length)
            throw new BadRequestException(
              'Thứ tự vượt quá số giai đoạn trong biểu mẫu.',
            );
          if (position === index && data.stage_name === stage.stage_name)
            return;
          if (data.stage_name !== stage.stage_name)
            stage = await tx.mixingActivityTemplateStages.update({
              where: { id: stage.id },
              data: { stage_name: data.stage_name },
              select: mixingStageSelect,
            });
        }
        stages.splice(index, 1);
      }

      if (position >= 0) stages.splice(position, 0, stage);
      const changedOrders = stages.flatMap((entry, index) =>
        entry.stage_order === index + 1
          ? []
          : [{ id: entry.id, order: index + 1 }],
      );
      // Free the affected positions before assigning their final values.
      for (const { id } of changedOrders)
        await tx.mixingActivityTemplateStages.update({
          where: { id },
          data: { stage_order: -id },
        });
      for (const { id, order } of changedOrders)
        await tx.mixingActivityTemplateStages.update({
          where: { id },
          data: { stage_order: order },
        });

      await writeAuditLog(tx, {
        actorId,
        entityType: 'mixing_activity_template_stages',
        entityId: stage.id,
        entityName: stage.stage_name,
        action:
          'submission_id' in data
            ? 'CREATE'
            : data.operation === 'delete'
              ? 'DELETE'
              : 'UPDATE',
        oldValues:
          data.operation === 'create' || data.operation === 'duplicate'
            ? undefined
            : { template_id: templateId, ...previous },
        newValues:
          position < 0
            ? undefined
            : { template_id: templateId, ...stage, stage_order: position + 1 },
      });
    });
  }

  async changeMixingStageStep(
    itemId: number,
    templateId: number,
    stageId: number,
    actorId: number,
    input: MixingStageStepOperation,
  ) {
    validateItemId(itemId);
    validateItemId(templateId);
    validateItemId(stageId);
    await this.prisma.$transaction(async (tx) => {
      await this.lockMixingTemplate(tx, itemId, templateId);
      const stage = await tx.mixingActivityTemplateStages.findUnique({
        where: { id: stageId, template_id: templateId },
        select: { id: true },
      });
      if (!stage)
        throw new NotFoundException(
          'Không tìm thấy giai đoạn trong biểu mẫu này.',
        );
      const steps = tx.mixingActivityTemplateStageSteps;
      if ('submission_id' in input) {
        const existing = await steps.findUnique({
          where: {
            stage_id_submission_id: {
              stage_id: stageId,
              submission_id: input.submission_id,
            },
          },
          select: { id: true },
        });
        if (existing) return;
      }

      const siblings = await steps.findMany({
        where: { stage_id: stageId },
        orderBy: { step_order: 'asc' },
        select: mixingStepSelect,
      });
      const previous =
        input.operation === 'create'
          ? undefined
          : siblings.find((step) => step.id === input.step_id);
      if (input.operation !== 'create' && !previous)
        throw new NotFoundException('Không tìm thấy bước trong giai đoạn này.');

      const setOrder = (id: number, step_order: number) =>
        steps.update({ where: { id }, data: { step_order } });
      let next: (typeof siblings)[number] | undefined;

      if (input.operation === 'create' || input.operation === 'update') {
        if (
          siblings.some(
            (step) =>
              step.id !== previous?.id && step.step_order === input.step_order,
          )
        )
          throw new ConflictException(
            'Thứ tự này đã được sử dụng trong giai đoạn.',
          );
        const fields = {
          step_name: input.step_name,
          step_order: input.step_order,
        };
        if (input.operation === 'create') {
          next = await steps.create({
            data: {
              ...fields,
              stage_id: stageId,
              submission_id: input.submission_id,
            },
            select: mixingStepSelect,
          });
        } else if (previous) {
          if (
            previous.step_name === fields.step_name &&
            previous.step_order === fields.step_order
          )
            return;
          next = await steps.update({
            where: { id: previous.id },
            data: fields,
            select: mixingStepSelect,
          });
        }
      } else if (previous) {
        const index = siblings.indexOf(previous);
        if (input.operation === 'delete') {
          await steps.delete({ where: { id: previous.id } });
          siblings.splice(index, 1);
          for (const [position, step] of siblings.entries()) {
            if (step.step_order !== position + 1)
              await setOrder(step.id, position + 1);
          }
        } else if (input.operation === 'duplicate') {
          const following = siblings.slice(index + 1);
          if ((following.at(-1) ?? previous).step_order === 2_147_483_647)
            throw new ConflictException(
              'Thứ tự bước đã đạt giới hạn. Vui lòng điều chỉnh thứ tự trước khi nhân bản.',
            );
          // Shift from the end so each destination is free before it is written.
          for (const step of following.reverse())
            await setOrder(step.id, step.step_order + 1);
          next = await steps.create({
            data: {
              step_name: previous.step_name,
              step_order: previous.step_order + 1,
              stage_id: stageId,
              submission_id: input.submission_id,
            },
            select: mixingStepSelect,
          });
        } else {
          const offset = input.direction === 'up' ? -1 : 1;
          const target = siblings[index + offset];
          // A repeat request can arrive after the same pair has already swapped.
          if (siblings[index - offset]?.id === input.target_id) return;
          if (target?.id !== input.target_id)
            throw new ConflictException(
              'Thứ tự bước đã thay đổi. Vui lòng tải lại biểu mẫu.',
            );
          await setOrder(previous.id, 0);
          await setOrder(target.id, previous.step_order);
          await setOrder(previous.id, target.step_order);
          next = { ...previous, step_order: target.step_order };
        }
      }

      const step = next ?? previous;
      if (!step) return;
      const creating =
        input.operation === 'create' || input.operation === 'duplicate';
      await writeAuditLog(tx, {
        actorId,
        entityType: 'mixing_activity_template_stage_steps',
        entityId: step.id,
        entityName: step.step_name,
        action: creating
          ? 'CREATE'
          : input.operation === 'delete'
            ? 'DELETE'
            : 'UPDATE',
        oldValues:
          !creating && previous
            ? { template_id: templateId, stage_id: stageId, ...previous }
            : undefined,
        newValues: next
          ? { template_id: templateId, stage_id: stageId, ...next }
          : undefined,
      });
    });
  }

  private async lockMixingTemplate(
    tx: Prisma.TransactionClient,
    itemId: number,
    templateId: number,
  ) {
    const [template] = await tx.$queryRaw<{ id: number }[]>`
      SELECT id FROM mixing_activity_templates
      WHERE id = ${templateId} AND item_id = ${itemId} FOR UPDATE
    `;
    if (!template)
      throw new NotFoundException('Không tìm thấy biểu mẫu pha chế.');
  }

  async save(actorId: number, data: Prisma.ItemsCreateInput, id?: number) {
    if (id !== undefined) validateItemId(id);
    try {
      return await this.prisma.$transaction(async (tx) => {
        if (id === undefined) {
          return this.createItem(tx, actorId, data);
        }

        const previous = await this.lockItem(tx, id);
        const item = await tx.items.update({ where: { id }, data });
        if (
          previous.item_code !== item.item_code ||
          previous.item_name !== item.item_name ||
          previous.unit !== item.unit ||
          previous.packaging_spec !== item.packaging_spec ||
          previous.carton_size !== item.carton_size ||
          previous.shelf_life_months !== item.shelf_life_months
        ) {
          await writeAuditLog(tx, {
            actorId,
            entityType: 'items',
            entityId: item.id,
            entityName: item.item_name,
            action: 'UPDATE',
            oldValues: previous,
            newValues: item,
          });
        }
        return item;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002')
          throw new ConflictException('Item code already exists');
        if (error.code === 'P2025')
          throw new NotFoundException('Item not found');
      }
      throw error;
    }
  }

  async importRows(actorId: number, rows: ItemWorkbookRow[]) {
    return this.prisma.$transaction(
      async (tx) => {
        for (const { number, item } of rows) {
          try {
            await this.createItem(tx, actorId, item);
          } catch (error) {
            if (
              error instanceof Prisma.PrismaClientKnownRequestError &&
              error.code === 'P2002'
            ) {
              throw new ConflictException({
                message:
                  'Danh mục đã thay đổi sau khi xem trước. Hãy tải lại tệp để kiểm tra mã hàng trùng.',
                errors: [
                  {
                    row: number,
                    message: 'Mã hàng đã tồn tại.',
                  },
                ],
              });
            }
            throw error;
          }
        }
        return { count: rows.length };
      },
      { timeout: 30_000 },
    );
  }

  async previewImport(rows: ItemWorkbookPreviewRow[]) {
    const candidates = rows.flatMap(({ number, item }) =>
      item
        ? [
            Prisma.sql`
      SELECT CAST(${number} AS UNSIGNED) AS source_row,
             CAST(${item.item_code} AS CHAR CHARACTER SET utf8mb4) COLLATE utf8mb4_unicode_ci AS item_code
    `,
          ]
        : [],
    );
    // Match the database collation used by the unique item code index.
    const matches = candidates.length
      ? await this.prisma.$queryRaw<
          {
            source_row: bigint | number;
            file_count: bigint | number;
            existing_id: number | null;
          }[]
        >`
      SELECT uploaded.source_row,
             COUNT(*) OVER (PARTITION BY uploaded.item_code) AS file_count,
             items.id AS existing_id
      FROM (${Prisma.join(candidates, ' UNION ALL ')}) AS uploaded
      LEFT JOIN items ON items.item_code = uploaded.item_code
    `
      : [];
    const byRow = new Map(
      matches.map((match) => [Number(match.source_row), match]),
    );
    const eligible: ItemWorkbookRow[] = [];
    const preview = rows.map(({ number, item, error, values }) => {
      if (!item)
        return { number, values, status: 'invalid' as const, message: error };
      const match = byRow.get(number);
      if (!match)
        throw new InternalServerErrorException(
          'Không thể kiểm tra mã hàng trong tệp.',
        );
      const duplicateInCatalog = match.existing_id !== null;
      const duplicateInFile = Number(match.file_count) > 1;
      if (duplicateInCatalog || duplicateInFile) {
        const reasons = [
          duplicateInCatalog ? 'Mã hàng đã có trong danh mục.' : '',
          duplicateInFile ? 'Mã hàng xuất hiện nhiều lần trong tệp.' : '',
        ];
        return {
          number,
          values,
          status: 'duplicate' as const,
          message: reasons.filter(Boolean).join(' '),
        };
      }
      eligible.push({ number, item });
      return { number, values, status: 'eligible' as const, message: null };
    });
    return { preview, eligible };
  }

  private async createItem(
    tx: Prisma.TransactionClient,
    actorId: number,
    data: Prisma.ItemsCreateInput,
  ) {
    const item = await tx.items.create({ data });
    await writeAuditLog(tx, {
      actorId,
      entityType: 'items',
      entityId: item.id,
      entityName: item.item_name,
      action: 'CREATE',
      newValues: item,
    });
    return item;
  }

  async delete(actorId: number, id: number) {
    validateItemId(id);
    try {
      await this.prisma.$transaction(async (tx) => {
        const item = await this.lockItem(tx, id);
        await tx.items.delete({ where: { id } });
        await writeAuditLog(tx, {
          actorId,
          entityType: 'items',
          entityId: item.id,
          entityName: item.item_name,
          action: 'DELETE',
          oldValues: item,
        });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025')
          throw new NotFoundException('Item not found');
        if (error.code === 'P2003')
          throw new ConflictException('Item is in use');
      }
      throw error;
    }
  }

  private async lockItem(tx: Prisma.TransactionClient, id: number) {
    const [item] = await tx.$queryRaw<Items[]>`
      SELECT id, item_code, item_name, unit, packaging_spec, carton_size, shelf_life_months
      FROM items WHERE id = ${id} FOR UPDATE
    `;
    if (!item) throw new NotFoundException('Item not found');
    return item;
  }
}
