import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import type { AuditAction, Prisma } from '@prisma/client';
import { AccessControlService } from '../access-control/access-control.service';
import { PrismaService } from '../prisma.service';

export const auditPageSize = 20;

const removedMaterialFields = new Set([
  'planned_quantity',
  'actual_issued_quantity',
  'notes',
]);

function visibleMaterialValues(value: Prisma.JsonValue) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  return Object.fromEntries(
    Object.entries(value).filter(([key]) => !removedMaterialFields.has(key)),
  );
}

@Injectable()
export class AuditLogsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessControlService,
  ) {}

  async list(
    userId: number,
    filter: {
      page: number;
      keyword?: string;
      entity_type?: string;
      action?: AuditAction;
    },
  ) {
    const canReadAll = await this.canReadAll(userId);
    const term = filter.keyword?.replace(/[\\%_]/g, '\\$&');
    const where: Prisma.AuditLogsWhereInput = {
      actor_id: canReadAll ? undefined : userId,
      entity_type: filter.entity_type || undefined,
      action: filter.action,
      OR: term
        ? [
            { entity_id: { contains: term } },
            { entity_name: { contains: term } },
            { actor_name: { contains: term } },
            { reason: { contains: term } },
          ]
        : undefined,
    };
    return this.readPage(where, filter.page, canReadAll);
  }

  async listForOrder(userId: number, orderId: number, filter: {
    page: number;
    scope: 'order' | 'lot';
  }) {
    const canReadAll = await this.canReadAll(userId);
    const order = await this.prisma.productionOrders.findUnique({
      where: { id: orderId },
      select: { id: true },
    });
    if (!order) throw new NotFoundException('Không tìm thấy lệnh sản xuất.');

    const entities: Prisma.AuditLogsWhereInput[] = [
      { entity_type: 'production_orders', entity_id: String(orderId) },
    ];
    if (filter.scope === 'lot') {
      const reference: Prisma.AuditLogsWhereInput[] = [
        { old_values: { path: '$.production_order_id', equals: orderId } },
        { new_values: { path: '$.production_order_id', equals: orderId } },
      ];
      const [checks, records] = await Promise.all([
        this.prisma.productionOrderHygieneChecks.findMany({
          where: { production_order_id: orderId }, select: { id: true },
        }),
        // A deleted mixing record can still have older signatures without a stored order ID.
        this.prisma.auditLogs.findMany({
          where: { entity_type: 'production_order_mixing_records', OR: reference },
          select: { entity_id: true },
          distinct: ['entity_id'],
        }),
      ]);
      // Imported material summaries also use this entity type, with the order ID as their entity ID.
      entities.push(
        { entity_type: 'production_order_materials', OR: reference },
        { entity_type: 'production_order_equipment_parameters', OR: reference },
        { entity_type: { in: ['production_order_tablet_checks', 'production_order_appearance_checks'] }, OR: reference },
        {
          entity_type: 'production_order_hygiene_checks',
          OR: [...reference, { entity_id: { in: checks.map(({ id }) => String(id)) } }],
        },
        {
          entity_type: 'production_order_mixing_records',
          entity_id: { in: records.map(({ entity_id }) => entity_id) },
        },
      );
    }

    return this.readPage({
      actor_id: canReadAll ? undefined : userId,
      OR: entities,
    }, filter.page, canReadAll);
  }

  private async canReadAll(userId: number) {
    const access = await this.access.getUserAccess(userId);
    if (!access) throw new UnauthorizedException();
    return access.permissions.has('permissions.list');
  }

  private async readPage(where: Prisma.AuditLogsWhereInput, page: number, canReadAll: boolean) {
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.auditLogs.findMany({
        where,
        orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * auditPageSize,
        take: auditPageSize,
      }),
      this.prisma.auditLogs.count({ where }),
    ]);
    return {
      data: rows.map(({ id, ...row }) => ({
        ...row,
        id: id.toString(),
        ...(row.entity_type === 'production_order_materials' && {
          old_values: visibleMaterialValues(row.old_values),
          new_values: visibleMaterialValues(row.new_values),
        }),
      })),
      meta: {
        page,
        total,
        total_pages: Math.ceil(total / auditPageSize),
      },
      scope: canReadAll ? 'all' : 'self',
    };
  }
}
