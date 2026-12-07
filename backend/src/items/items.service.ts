import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ItemType, Prisma, type Items } from '@prisma/client';
import { writeAuditLog } from '../audit-logs/write-audit-log';
import { PrismaService } from '../prisma.service';
import type { ItemWorkbookPreviewRow, ItemWorkbookRow } from './items-workbook';
import type { MixingActivityTemplateInput } from './mixing-activity-template.schema';

export const itemPageSize = 50;
const mixingActivityTemplateSummary = {
  id: true,
  version: true,
  batch_size: true,
  unit_of_measure: true,
  description: true,
} satisfies Prisma.MixingActivityTemplatesSelect;

function validateItemId(id: number) {
  if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) {
    throw new NotFoundException('Item not found');
  }
}

function serializeItem(item: Items) {
  return {
    ...item,
    item_type: item.item_type === ItemType.UNCLASSIFIED ? null : item.item_type,
  };
}

@Injectable()
export class ItemsService {
  constructor(private readonly prisma: PrismaService) {}

  async list({
    q,
    name = '',
    unit,
    page,
  }: {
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
      items: items.slice(0, itemPageSize).map(serializeItem),
      hasMore: items.length > itemPageSize,
    };
  }

  async get(id: number) {
    validateItemId(id);
    const item = await this.prisma.items.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('Item not found');
    return serializeItem(item);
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

  async save(actorId: number, data: Prisma.ItemsCreateInput, id?: number) {
    if (id !== undefined) validateItemId(id);
    try {
      return await this.prisma.$transaction(async (tx) => {
        if (id === undefined) {
          return this.createItem(tx, actorId, data);
        }

        const previous = serializeItem(await this.lockItem(tx, id));
        const item = serializeItem(
          await tx.items.update({ where: { id }, data }),
        );
        if (
          previous.item_code !== item.item_code ||
          previous.item_name !== item.item_name ||
          previous.item_type !== item.item_type ||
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
          throw new ConflictException(
            'Item code already exists for this item type',
          );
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
                    message: 'Mã hàng và loại hàng hoá đã tồn tại.',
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
             CAST(${item.item_code} AS CHAR CHARACTER SET utf8mb4) COLLATE utf8mb4_unicode_ci AS item_code,
             CAST(${item.item_type ?? ItemType.UNCLASSIFIED} AS CHAR CHARACTER SET utf8mb4) COLLATE utf8mb4_unicode_ci AS item_type
    `,
          ]
        : [],
    );
    // Match the database collation used by the unique code and type index.
    const matches = candidates.length
      ? await this.prisma.$queryRaw<
          {
            source_row: bigint | number;
            file_count: bigint | number;
            existing_id: number | null;
          }[]
        >`
      SELECT uploaded.source_row,
             COUNT(*) OVER (PARTITION BY uploaded.item_code, uploaded.item_type) AS file_count,
             items.id AS existing_id
      FROM (${Prisma.join(candidates, ' UNION ALL ')}) AS uploaded
      LEFT JOIN items ON items.item_code = uploaded.item_code AND items.item_type = uploaded.item_type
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
          duplicateInCatalog ? 'Mã và loại hàng đã có trong danh mục.' : '',
          duplicateInFile
            ? 'Mã và loại hàng xuất hiện nhiều lần trong tệp.'
            : '',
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
    const item = serializeItem(await tx.items.create({ data }));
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
          oldValues: serializeItem(item),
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
      SELECT id, item_code, item_name, item_type, unit, packaging_spec, carton_size, shelf_life_months
      FROM items WHERE id = ${id} FOR UPDATE
    `;
    if (!item) throw new NotFoundException('Item not found');
    return item;
  }
}
