import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

export const completedOrderMessage = 'Lệnh đã kết thúc sản xuất.';

function requireOrder<T>(order: T | null | undefined): T {
  if (!order) throw new NotFoundException('Lệnh sản xuất không còn tồn tại.');
  return order;
}

function requireWritable<T extends { completed_at: Date | null }>(order: T) {
  if (order.completed_at) throw new ConflictException(completedOrderMessage);
  return order;
}

export async function lockProductionOrder(
  tx: Prisma.TransactionClient,
  orderId: number,
) {
  const [order] = await tx.$queryRaw<
    { item_id: number; batch_number: string; completed_at: Date | null }[]
  >`
    SELECT item_id, batch_number, completed_at
    FROM production_orders WHERE id = ${orderId} FOR UPDATE
  `;
  return requireOrder(order);
}

export async function lockWritableProductionOrder(
  tx: Prisma.TransactionClient,
  orderId: number,
) {
  return requireWritable(await lockProductionOrder(tx, orderId));
}

export async function checkWritableProductionOrder(
  db: Prisma.TransactionClient,
  orderId: number,
) {
  const order = await db.productionOrders.findUnique({
    where: { id: orderId },
    select: { completed_at: true },
  });
  requireWritable(requireOrder(order));
}
