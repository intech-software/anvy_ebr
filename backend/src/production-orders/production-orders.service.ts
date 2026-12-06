import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  ItemType,
  Prisma,
  type ProductionOrderMaterials,
} from '@prisma/client';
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
  order_code: true,
  batch_number: true,
  batch_size: true,
  unit: true,
  production_date: true,
  expiry_date: true,
  creator_name: true,
  created_at: true,
  updated_at: true,
} satisfies Prisma.ProductionOrdersSelect;

type Order = Prisma.ProductionOrdersGetPayload<{ select: typeof orderSelect }>;

interface OrderInput {
  item_id: number;
  order_code?: string | null;
  batch_number: string;
  batch_size: Prisma.Decimal;
  unit: string;
  production_date?: Date | null;
  expiry_date?: Date | null;
}

function dateOnly(value: Date | null) {
  return value?.toISOString().slice(0, 10) ?? null;
}

function serializeMaterial(material: ProductionOrderMaterials) {
  return {
    ...material,
    planned_quantity: material.planned_quantity.toFixed(),
    actual_issued_quantity: material.actual_issued_quantity?.toFixed() ?? null,
    expiry_date: dateOnly(material.expiry_date),
  };
}

function validateDates(productionDate: Date | null, expiryDate: Date | null) {
  if (productionDate && expiryDate && expiryDate < productionDate) {
    throw new UnprocessableEntityException(
      'Expiry date cannot precede the production date',
    );
  }
}

function serializeOrder({ item, batch_size, ...order }: Order) {
  return {
    ...order,
    batch_size: batch_size.toFixed(),
    production_date: dateOnly(order.production_date),
    expiry_date: dateOnly(order.expiry_date),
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
    order_code: order.order_code,
    batch_number: order.batch_number,
    batch_size: order.batch_size.toFixed(),
    unit: order.unit,
    production_date: dateOnly(order.production_date),
    expiry_date: dateOnly(order.expiry_date),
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

  async listMaterials(id: number) {
    const order = await this.prisma.productionOrders.findUnique({
      where: { id },
      select: { materials: { orderBy: { id: 'asc' } } },
    });
    if (!order) throw new NotFoundException('Production order not found');
    return order.materials.map(serializeMaterial);
  }

  async createMaterial(
    actorId: number,
    id: number,
    data: Omit<
      Prisma.ProductionOrderMaterialsUncheckedCreateInput,
      'id' | 'production_order_id'
    >,
  ) {
    return this.prisma.$transaction(async (tx) => {
      await this.lockOrder(tx, id);
      const material = serializeMaterial(
        await tx.productionOrderMaterials.create({
          data: { ...data, production_order_id: id },
        }),
      );
      await writeAuditLog(tx, {
        actorId,
        entityType: 'production_order_materials',
        entityId: material.id,
        entityName: material.material_name,
        action: 'CREATE',
        newValues: material,
      });
      return material;
    });
  }

  async save(actorId: number, data: OrderInput, id?: number) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        if (id === undefined) {
          validateDates(data.production_date ?? null, data.expiry_date ?? null);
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
        const productionDate =
          data.production_date === undefined
            ? previous.production_date
            : data.production_date;
        const expiryDate =
          data.expiry_date === undefined
            ? previous.expiry_date
            : data.expiry_date;
        validateDates(productionDate, expiryDate);
        if (
          previous.item_id === data.item_id &&
          (data.order_code === undefined ||
            previous.order_code === data.order_code) &&
          previous.batch_number === data.batch_number &&
          previous.batch_size.equals(data.batch_size) &&
          previous.unit === data.unit &&
          previous.production_date?.getTime() === productionDate?.getTime() &&
          previous.expiry_date?.getTime() === expiryDate?.getTime()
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
