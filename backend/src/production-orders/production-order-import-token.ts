import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import { ImportPreviewToken } from '../import-preview-token';
import {
  maxMaterialRows,
  workbookMaterialSchema,
  workbookOrderSchema,
  type ProductionOrderWorkbook,
} from './production-order-workbook';

const tokenSchema = z.object({
  expectedOrder: z.string().min(1),
  workbook: z.object({
    productCode: z.string().min(1).max(191),
    productName: z.string(),
    itemType: z.enum(['BTP', 'TP']).optional(),
    order: workbookOrderSchema,
    materials: z.array(workbookMaterialSchema).min(1).max(maxMaterialRows),
  }),
});

function serializeDate(date?: Date | null) {
  return date?.toISOString().slice(0, 10) ?? null;
}

@Injectable()
export class ProductionOrderImportToken {
  private readonly token: ImportPreviewToken;

  constructor(config: ConfigService) {
    this.token = new ImportPreviewToken(config, 'production-order');
  }

  issue(
    actorId: number,
    workbook: ProductionOrderWorkbook,
    expectedOrder: string,
  ) {
    const { order, materials } = workbook;
    return this.token.issue(actorId, {
      expectedOrder,
      workbook: {
        ...workbook,
        order: {
          ...order,
          batch_size: order.batch_size.toFixed(),
          production_date: serializeDate(order.production_date),
          expiry_date: serializeDate(order.expiry_date),
        },
        materials: materials.map((row) => ({
          ...row,
          batch_number: row.batch_number ?? '',
          expiry_date: serializeDate(row.expiry_date),
          actual_export_quantity: row.actual_export_quantity?.toFixed() ?? null,
        })),
      },
    });
  }

  verify(actorId: number, token: unknown) {
    return this.token.verify(actorId, token, tokenSchema);
  }
}
