import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma, type Items } from '@prisma/client';
import { writeAuditLog } from '../audit-logs/write-audit-log';
import { PrismaService } from '../prisma.service';
import {
  checkRequiredFeatures,
  itemFeatures,
  readFeatureSnapshot,
} from '../items/item-features';
import {
  completedOrderMessage,
  lockProductionOrder,
  lockWritableProductionOrder,
} from './production-order-lock';
import type { ProductionOrderWorkbook } from './production-order-workbook';
import { ProductionPhotoStorageService } from './production-photo-storage.service';

export const productionOrderPageSize = 50;

const orderSelect = {
  id: true,
  item_id: true,
  item: {
    select: {
      id: true,
      item_code: true,
      item_name: true,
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
  completed_at: true,
} satisfies Prisma.ProductionOrdersSelect;

type Order = Prisma.ProductionOrdersGetPayload<{ select: typeof orderSelect }>;
type MaterialInput = Omit<
  Prisma.ProductionOrderMaterialsUncheckedCreateInput,
  'id' | 'production_order_id'
>;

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

function serializeMaterial<
  T extends {
    expiry_date?: Date | null;
    actual_export_quantity?: Prisma.Decimal | null;
  },
>(material: T) {
  return {
    ...material,
    expiry_date: dateOnly(material.expiry_date ?? null),
    actual_export_quantity: material.actual_export_quantity?.toFixed() ?? null,
  };
}

function validateDates(productionDate: Date | null, expiryDate: Date | null) {
  if (productionDate && expiryDate && expiryDate < productionDate) {
    throw new UnprocessableEntityException(
      'Expiry date cannot precede the production date',
    );
  }
}

function serializeOrder({ batch_size, ...order }: Order) {
  return {
    ...order,
    batch_size: batch_size.toFixed(),
    production_date: dateOnly(order.production_date),
    expiry_date: dateOnly(order.expiry_date),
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
  constructor(
    private readonly prisma: PrismaService,
    private readonly photoStorage: ProductionPhotoStorageService,
  ) {}

  async list(page: number, q: string) {
    const terms = [
      ...new Set(q.normalize('NFC').split(/\s+/u).filter(Boolean)),
    ];
    const orders = await this.prisma.productionOrders.findMany({
      where: {
        AND: terms.map((term) => {
          const contains = term.replace(/[\\%_]/g, '\\$&');
          const matches: Prisma.ProductionOrdersWhereInput[] = [
            { batch_number: { contains } },
            { order_code: { contains } },
            { item: { item_code: { contains } } },
            { item: { item_name: { contains } } },
          ];
          if (/^\d+$/.test(term) && Number(term) <= 2_147_483_647) {
            matches.push({ id: Number(term) });
          }
          return { OR: matches };
        }),
      },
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
      select: {
        ...orderSelect,
        feature_config_snapshot: true,
        item: { select: { ...orderSelect.item.select, featureConfig: true } },
      },
    });
    if (!order) throw new NotFoundException('Production order not found');
    const {
      feature_config_snapshot,
      item: { featureConfig, ...item },
      ...fields
    } = order;
    return {
      ...serializeOrder({ ...fields, item }),
      features: order.completed_at
        ? readFeatureSnapshot(feature_config_snapshot, order.item_id)
        : itemFeatures(featureConfig?.settings),
    };
  }

  async listMaterials(id: number) {
    const order = await this.prisma.productionOrders.findUnique({
      where: { id },
      select: {
        materials: {
          orderBy: { id: 'asc' },
          omit: { notes: true },
          include: {
            _count: { select: { weighingPhotos: true } },
            weighingPhotos: {
              select: { id: true },
              orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
              take: 2,
            },
          },
        },
      },
    });
    if (!order) throw new NotFoundException('Production order not found');
    return order.materials.map(({ _count, weighingPhotos, ...material }) => ({
      ...serializeMaterial(material),
      photo_count: _count.weighingPhotos,
      photo_previews: weighingPhotos,
    }));
  }

  async createMaterial(actorId: number, id: number, data: MaterialInput) {
    return this.prisma.$transaction(async (tx) => {
      await this.lockOrder(tx, id);
      const material = serializeMaterial(
        await tx.productionOrderMaterials.create({
          data: { ...data, production_order_id: id },
          omit: { notes: true },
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

  async updateMaterial(
    actorId: number,
    orderId: number,
    materialId: number,
    data: Partial<Omit<MaterialInput, 'actual_export_rows' | 'notes'>>,
  ) {
    await this.prisma.$transaction(async (tx) => {
      await this.lockOrder(tx, orderId);
      const where = { id: materialId, production_order_id: orderId };
      const previous = await tx.productionOrderMaterials.findUnique({
        where,
        omit: { notes: true },
      });
      if (!previous)
        throw new NotFoundException(
          'Nguyên liệu không còn tồn tại trong phiếu cân.',
        );
      if (data.actual_export_quantity !== undefined) {
        const { owner } = await this.materialQuantityGroup(
          tx,
          orderId,
          materialId,
        );
        if (owner.id !== materialId)
          throw new ConflictException(
            'Hãy sửa số lượng thực xuất ở dòng đầu của ô gộp.',
          );
      }

      const material = await tx.productionOrderMaterials.update({
        where,
        data,
        omit: { notes: true },
      });
      await writeAuditLog(tx, {
        actorId,
        entityType: 'production_order_materials',
        entityId: materialId,
        entityName: material.material_name,
        action: 'UPDATE',
        oldValues: serializeMaterial(previous),
        newValues: serializeMaterial(material),
      });
    });
  }

  async deleteMaterial(actorId: number, orderId: number, materialId: number) {
    const keys = await this.prisma.$transaction(async (tx) => {
      await this.lockOrder(tx, orderId);
      const { owner, next, size } = await this.materialQuantityGroup(
        tx,
        orderId,
        materialId,
      );
      if (size > 1) {
        // The value of a merged quantity cell lives on its first row.
        await tx.productionOrderMaterials.update({
          where: { id: owner.id === materialId ? next.id : owner.id },
          data: {
            actual_export_quantity: owner.actual_export_quantity,
            actual_export_rows: size - 1,
          },
        });
      }

      const where = { id: materialId, production_order_id: orderId };
      const { weighingPhotos, ...material } =
        await tx.productionOrderMaterials.findUniqueOrThrow({
          where,
          omit: { notes: true },
          include: { weighingPhotos: { select: { storage_key: true } } },
        });
      await tx.productionOrderMaterials.delete({ where });
      await writeAuditLog(tx, {
        actorId,
        entityType: 'production_order_materials',
        entityId: materialId,
        entityName: material.material_name,
        action: 'DELETE',
        oldValues: {
          ...serializeMaterial(material),
          photo_count: weighingPhotos.length,
        },
      });
      return weighingPhotos.map(({ storage_key }) => storage_key);
    });
    await this.photoStorage.remove(keys);
  }

  private async materialQuantityGroup(
    tx: Prisma.TransactionClient,
    orderId: number,
    materialId: number,
  ) {
    const rows = await tx.productionOrderMaterials.findMany({
      where: { production_order_id: orderId },
      orderBy: { id: 'asc' },
      select: {
        id: true,
        actual_export_rows: true,
        actual_export_quantity: true,
      },
    });
    for (let start = 0; start < rows.length;) {
      const owner = rows[start];
      const end = Math.min(
        start + Math.max(1, owner.actual_export_rows),
        rows.length,
      );
      if (rows.slice(start, end).some(({ id }) => id === materialId))
        return { owner, next: rows[start + 1], size: end - start };
      start = end;
    }
    throw new NotFoundException(
      'Nguyên liệu không còn tồn tại trong phiếu cân.',
    );
  }

  async importMaterials(
    actorId: number,
    id: number,
    materials: readonly MaterialInput[],
    fingerprint: string,
  ) {
    return this.prisma.$transaction(
      async (tx) => {
        const order = await this.lockOrder(tx, id);
        const previous = await tx.auditLogs.findFirst({
          where: {
            entity_type: 'production_order_materials',
            entity_id: String(id),
            action: 'CREATE',
            new_values: { path: '$.workbook_fingerprint', equals: fingerprint },
          },
          select: { id: true },
        });
        if (previous) {
          return { materialCount: materials.length, alreadyImported: true };
        }
        const materialCount = await this.insertWorkbookMaterials(
          tx,
          actorId,
          order,
          materials,
          { workbook_fingerprint: fingerprint },
        );
        return { materialCount, alreadyImported: false };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
    );
  }

  private async insertWorkbookMaterials(
    tx: Prisma.TransactionClient,
    actorId: number,
    order: Order,
    materials: readonly MaterialInput[],
    auditDetails?: Prisma.InputJsonObject,
  ) {
    const { count } = await tx.productionOrderMaterials.createMany({
      data: materials.map((material) => ({
        ...material,
        production_order_id: order.id,
      })),
    });
    await writeAuditLog(tx, {
      actorId,
      entityType: 'production_order_materials',
      entityId: order.id,
      entityName: order.batch_number,
      action: 'CREATE',
      newValues: {
        ...auditDetails,
        production_order_id: order.id,
        material_count: count,
      },
    });
    return count;
  }

  async previewWorkbook(workbook: ProductionOrderWorkbook) {
    const { summary, blockedReason } = await this.planWorkbookImport(
      this.prisma,
      workbook,
      false,
    );
    return {
      order: summary,
      materials: workbook.materials.map(serializeMaterial),
      blockedReason,
    };
  }

  async importWorkbook(
    actorId: number,
    workbook: ProductionOrderWorkbook,
    expectedOrder: string,
  ) {
    const { materials } = workbook;
    return this.prisma.$transaction(
      async (tx) => {
        const { previous, data, summary } = await this.planWorkbookImport(
          tx,
          workbook,
          true,
        );
        if (JSON.stringify(summary) !== expectedOrder) {
          throw new ConflictException(
            'Thông tin lệnh đã thay đổi. Hãy tải lại tệp để xem trước.',
          );
        }
        let saved: Order;
        if (!previous) {
          saved = await this.createOrder(tx, actorId, data);
        } else {
          saved = await tx.productionOrders.update({
            where: { id: previous.id },
            data: {
              order_code: data.order_code,
              production_date: data.production_date,
              expiry_date: data.expiry_date,
            },
            select: orderSelect,
          });
          await writeAuditLog(tx, {
            actorId,
            entityType: 'production_orders',
            entityId: saved.id,
            entityName: saved.batch_number,
            action: 'UPDATE',
            oldValues: auditValues(previous),
            newValues: auditValues(saved),
          });
        }
        const materialCount = await this.insertWorkbookMaterials(
          tx,
          actorId,
          saved,
          materials,
        );
        return { id: saved.id, materialCount };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
    );
  }

  private async planWorkbookImport(
    tx: Prisma.TransactionClient,
    workbook: ProductionOrderWorkbook,
    lock: boolean,
  ) {
    const { productCode, order } = workbook;
    // A confirmation reads the product while locking it against competing imports.
    const product = lock
      ? (
          await tx.$queryRaw<Pick<Items, 'id' | 'item_name' | 'unit'>[]>`
          SELECT id, item_name, unit FROM items WHERE item_code = ${productCode} FOR UPDATE
        `
        )[0]
      : await tx.items.findUnique({
          where: { item_code: productCode },
          select: { id: true, item_name: true, unit: true },
        });
    if (!product)
      throw new NotFoundException(
        `Mã sản phẩm ${productCode} chưa có trong danh mục hàng hoá.`,
      );

    const normalizedUnit = (value: string) =>
      value.normalize().trim().toLocaleLowerCase('vi').replace(/\s+/g, ' ');

    const unit = order.unit || product.unit;
    if (!unit)
      throw new BadRequestException(
        'Chưa có đơn vị tính cho cỡ lô ở ô C11 hoặc trong danh mục hàng hoá.',
      );
    const matching = await tx.productionOrders.findMany({
      where: {
        item_id: product.id,
        batch_number: order.batch_number,
        OR: [{ order_code: order.order_code }, { order_code: null }],
      },
      select: { id: true, order_code: true },
    });
    const coded = matching.filter(({ order_code }) => order_code !== null);
    const candidatesForImport = coded.length ? coded : matching;
    if (candidatesForImport.length > 1)
      throw new ConflictException(
        'Có nhiều lệnh khớp với tệp. Kiểm tra mã lệnh và số lô trước khi tải lại.',
      );
    const existingId = candidatesForImport[0]?.id;
    const previous =
      existingId === undefined
        ? null
        : lock
          ? await this.lockOrder(tx, existingId)
          : await tx.productionOrders.findUnique({
              where: { id: existingId },
              select: orderSelect,
            });
    if (existingId !== undefined && !previous) {
      throw new NotFoundException('Lệnh sản xuất không còn tồn tại.');
    }
    let blockedReason: string | null = null;
    if (previous?.completed_at) {
      blockedReason = completedOrderMessage;
    } else if (previous) {
      if (
        previous.item_id !== product.id ||
        previous.batch_number !== order.batch_number ||
        (previous.order_code !== null &&
          previous.order_code !== order.order_code) ||
        !previous.batch_size.equals(order.batch_size) ||
        normalizedUnit(previous.unit) !== normalizedUnit(unit)
      ) {
        throw new ConflictException(
          'Lệnh hiện có khác thông tin trong tệp. Kiểm tra mã lệnh, số lô, cỡ lô và đơn vị.',
        );
      }
      if (
        await tx.productionOrderMaterials.count({
          where: { production_order_id: existingId },
        })
      ) {
        blockedReason =
          'Lệnh này đã có nguyên liệu trong Phiếu cân. Không thể nhập lại.';
        if (lock) throw new ConflictException(blockedReason);
      }
      if (
        (order.production_date &&
          previous.production_date &&
          dateOnly(order.production_date) !==
            dateOnly(previous.production_date)) ||
        (order.expiry_date &&
          previous.expiry_date &&
          dateOnly(order.expiry_date) !== dateOnly(previous.expiry_date))
      ) {
        throw new ConflictException(
          'Ngày sản xuất hoặc hạn sử dụng trong tệp khác với lệnh hiện có.',
        );
      }
    }
    const productionDate =
      previous?.production_date ?? order.production_date ?? null;
    const expiryDate = previous?.expiry_date ?? order.expiry_date ?? null;
    validateDates(productionDate, expiryDate);
    const summary = {
      id: previous?.id ?? null,
      product_code: productCode,
      product_name: product.item_name,
      item_id: product.id,
      order_code: order.order_code,
      batch_number: order.batch_number,
      batch_size: order.batch_size.toFixed(),
      unit: previous?.unit ?? unit,
      production_date: dateOnly(productionDate),
      expiry_date: dateOnly(expiryDate),
    };
    const data = {
      ...order,
      unit,
      item_id: product.id,
      production_date: productionDate,
      expiry_date: expiryDate,
    };
    return { previous, data, summary, blockedReason };
  }

  async complete(actorId: number, id: number) {
    try {
      await this.prisma.$transaction(
        async (tx) => {
          const order = await lockProductionOrder(tx, id);
          if (order.completed_at) return;

          const config = await tx.itemFeatureConfig.findUnique({
            where: { item_id: order.item_id },
          });
          const features = itemFeatures(config?.settings);
          await checkRequiredFeatures(tx, id, features);
          const completed_at = new Date();
          await tx.productionOrders.update({
            where: { id },
            data: {
              completed_at,
              feature_config_snapshot: {
                version: 1,
                item_id: order.item_id,
                captured_at: completed_at.toISOString(),
                features,
              },
            },
            select: { id: true },
          });
          await writeAuditLog(tx, {
            actorId,
            entityType: 'production_orders',
            entityId: id,
            entityName: order.batch_number,
            action: 'UPDATE',
            reason: 'Kết thúc sản xuất',
            oldValues: { completed_at: null },
            newValues: { completed_at: completed_at.toISOString() },
          });
        },
        { timeout: 30_000 },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === 'P2028' ||
          error.code === 'P2034' ||
          (error.code === 'P2010' &&
            ['1205', '1213'].includes(String(error.meta?.code))))
      ) {
        throw new ConflictException(
          'Lô đang có thao tác ghi dữ liệu. Vui lòng thử kết thúc sản xuất lại.',
        );
      }
      throw error;
    }
  }

  async save(actorId: number, data: OrderInput, id?: number) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        if (id === undefined) {
          return serializeOrder(await this.createOrder(tx, actorId, data));
        }

        const previous = await this.lockOrder(tx, id);
        const { item_id, ...changes } = data;
        if (item_id !== previous.item_id) {
          throw new BadRequestException(
            'Không thể thay đổi mã sản phẩm của lô.',
          );
        }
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
          data: changes,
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

  private async createOrder(
    tx: Prisma.TransactionClient,
    actorId: number,
    data: OrderInput,
  ) {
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
    return order;
  }

  async delete(actorId: number, id: number) {
    const storageKeys = await this.prisma.$transaction(async (tx) => {
      const order = await this.lockOrder(tx, id);
      const weighing = await tx.productionOrderWeighingPhotos.findMany({
        where: {
          material: { production_order_id: id },
        },
        select: { storage_key: true },
      });
      const hygiene = await tx.productionOrderHygieneCheckPhotos.findMany({
        where: {
          hygieneCheck: { production_order_id: id },
        },
        select: { storage_key: true },
      });
      const appearance = await tx.productionOrderAppearanceCheckPhotos.findMany(
        {
          where: {
            appearanceCheck: { production_order_id: id },
          },
          select: { storage_key: true },
        },
      );
      const equipment =
        await tx.productionOrderEquipmentParameterPhotos.findMany({
          where: {
            equipmentParameter: { production_order_id: id },
          },
          select: { storage_key: true },
        });
      const mixing = await tx.productionOrderMixingStepPhotos.findMany({
        where: { step: { stage: { record: { production_order_id: id } } } },
        select: { storage_key: true },
      });
      await tx.productionOrders.delete({ where: { id } });
      await writeAuditLog(tx, {
        actorId,
        entityType: 'production_orders',
        entityId: id,
        entityName: order.batch_number,
        action: 'DELETE',
        oldValues: auditValues(order),
      });
      return [
        ...weighing,
        ...hygiene,
        ...appearance,
        ...equipment,
        ...mixing,
      ].map(({ storage_key }) => storage_key);
    });
    await this.photoStorage.remove(storageKeys);
  }

  private async lockOrder(tx: Prisma.TransactionClient, id: number) {
    // Serialize updates and deletes so the audit snapshot matches the saved row.
    await lockWritableProductionOrder(tx, id);
    return tx.productionOrders.findUniqueOrThrow({
      where: { id },
      select: orderSelect,
    });
  }
}
