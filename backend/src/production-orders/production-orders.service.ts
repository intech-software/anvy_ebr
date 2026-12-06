import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ItemType, Prisma } from '@prisma/client';
import { writeAuditLog } from '../audit-logs/write-audit-log';
import { PrismaService } from '../prisma.service';

export const productionOrderPageSize = 50;

const orderSelect = {
  id: true,
  item_id: true,
  item: {
    select: {
      id: true,
      item_code: true,
      item_name: true,
      item_type: true,
      unit: true,
    },
  },
  batch_number: true,
  batch_size: true,
  unit: true,
  creator_name: true,
  created_at: true,
  updated_at: true,
} satisfies Prisma.ProductionOrdersSelect;

type Order = Prisma.ProductionOrdersGetPayload<{ select: typeof orderSelect }>;

interface OrderInput {
  item_id: number;
  batch_number: string;
  batch_size: Prisma.Decimal;
  unit: string;
}

function serializeOrder({ item, batch_size, ...order }: Order) {
  return {
    ...order,
    batch_size: batch_size.toFixed(),
    item: {
      ...item,
      item_type:
        item.item_type === ItemType.UNCLASSIFIED ? null : item.item_type,
    },
  };
}

function auditValues(order: Order) {
  return {
    item_id: order.item_id,
    batch_number: order.batch_number,
    batch_size: order.batch_size.toFixed(),
    unit: order.unit,
  };
}

@Injectable()
export class ProductionOrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(page: number) {
    const orders = await this.prisma.productionOrders.findMany({
      orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * productionOrderPageSize,
      take: productionOrderPageSize + 1,
      select: orderSelect,
    });
    return {
      orders: orders.slice(0, productionOrderPageSize).map(serializeOrder),
      hasMore: orders.length > productionOrderPageSize,
    };
  }

  async get(id: number) {
    const order = await this.prisma.productionOrders.findUnique({
      where: { id },
      select: orderSelect,
    });
    if (!order) throw new NotFoundException('Production order not found');
    return serializeOrder(order);
  }

  async save(actorId: number, data: OrderInput, id?: number) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        if (id === undefined) {
          const actor = await tx.users.findUnique({
            where: { id: actorId },
            select: { username: true, name: true },
          });
          if (!actor) throw new UnauthorizedException();
          const order = await tx.productionOrders.create({
            data: {
              ...data,
              creator_id: actorId,
              creator_name: actor.name || actor.username,
            },
            select: orderSelect,
          });
          await writeAuditLog(tx, {
            actorId,
            entityType: 'production_orders',
            entityId: order.id,
            entityName: order.batch_number,
            action: 'CREATE',
            newValues: auditValues(order),
          });
          return serializeOrder(order);
        }

        const previous = await this.lockOrder(tx, id);
        if (
          previous.item_id === data.item_id &&
          previous.batch_number === data.batch_number &&
          previous.batch_size.equals(data.batch_size) &&
          previous.unit === data.unit
        ) {
          return serializeOrder(previous);
        }

        const order = await tx.productionOrders.update({
          where: { id },
          data,
          select: orderSelect,
        });
        await writeAuditLog(tx, {
          actorId,
          entityType: 'production_orders',
          entityId: id,
          entityName: order.batch_number,
          action: 'UPDATE',
          oldValues: auditValues(previous),
          newValues: auditValues(order),
        });
        return serializeOrder(order);
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw new ConflictException(
          'Product or creator is no longer available',
        );
      }
      throw error;
    }
  }

  async delete(actorId: number, id: number) {
    await this.prisma.$transaction(async (tx) => {
      const order = await this.lockOrder(tx, id);
      await tx.productionOrders.delete({ where: { id } });
      await writeAuditLog(tx, {
        actorId,
        entityType: 'production_orders',
        entityId: id,
        entityName: order.batch_number,
        action: 'DELETE',
        oldValues: auditValues(order),
      });
    });
  }

  private async lockOrder(tx: Prisma.TransactionClient, id: number) {
    // Serialize updates and deletes so the audit snapshot matches the saved row.
    const [row] = await tx.$queryRaw<{ id: number }[]>`
      SELECT id FROM production_orders WHERE id = ${id} FOR UPDATE
    `;
    if (!row) throw new NotFoundException('Production order not found');
    return tx.productionOrders.findUniqueOrThrow({
      where: { id },
      select: orderSelect,
    });
  }
}
