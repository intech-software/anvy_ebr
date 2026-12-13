import { Readable } from 'node:stream';
import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  Workbook,
  type Cell,
  type CellValue,
  type Row,
  type Worksheet,
} from 'exceljs';
import { z } from 'zod';
import { materialSchema, orderSchema } from './production-order-input.schema';

export const maxProductionOrderWorkbookBytes = 5 * 1024 * 1024;
export const maxMaterialRows = 500;
export const workbookMaterialSchema = materialSchema.extend({
  actual_export_quantity: z
    .string()
    .trim()
    .regex(/^[+-]?\d{1,15}(?:[.,]\d+)?$/)
    // Match the database scale before previewing or saving the workbook.
    .transform((quantity) =>
      new Prisma.Decimal(quantity.replace(',', '.')).toDecimalPlaces(
        6,
        Prisma.Decimal.ROUND_HALF_UP,
      ),
    )
    .refine((quantity) => quantity.abs().lessThan('1000000000000000'))
    .nullable()
    .optional(),
  actual_export_rows: z.number().int().min(1).max(maxMaterialRows).default(1),
});
export const workbookOrderSchema = orderSchema.omit({ item_id: true }).extend({
  order_code: z.string().trim().min(1).max(191),
  unit: orderSchema.shape.unit.nullable(),
});

function label(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ')
    .trim();
}

function cellValue(cell: Cell): CellValue {
  const value = cell.value;
  if (
    value &&
    typeof value === 'object' &&
    ('formula' in value || 'sharedFormula' in value)
  ) {
    if (value.result === undefined || value.result === null) {
      throw new BadRequestException(
        `Ô ${cell.address} chưa có kết quả công thức. Hãy lưu lại tệp trong Excel.`,
      );
    }
    return value.result;
  }
  return value;
}

export function cellText(cell: Cell) {
  const value = cellValue(cell);
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value.normalize().trim();
  if (typeof value === 'number') {
    const zeros = cell.numFmt;
    return Number.isSafeInteger(value) && /^0+$/.test(zeros)
      ? String(value).padStart(zeros.length, '0')
      : String(value);
  }
  if (typeof value === 'object' && 'richText' in value)
    return value.richText
      .map(({ text }) => text)
      .join('')
      .normalize()
      .trim();
  throw new BadRequestException(`Giá trị ở ô ${cell.address} không hợp lệ.`);
}

function materialCell(row: Row, column: number) {
  const cell = row.getCell(column);
  // A vertical merge shares a value down the column, not with neighboring fields.
  return cell.master.col === cell.col ? cell.master : null;
}

export function quantityText(cell: Cell | null) {
  if (!cell) return '0';
  const value = cellValue(cell);
  if (value == null) return '0';
  if (typeof value === 'number') return new Prisma.Decimal(value).toFixed();
  const text = cellText(cell).replace(/^−/, '-');
  if (/^[\s—–-]*$/.test(text)) return '0';
  if (/^[+-]?\d{1,3}(?:\.\d{3})+,\d+$/.test(text))
    return text.replace(/\./g, '');
  if (/^[+-]?\d{1,3}(?:,\d{3})+\.\d+$/.test(text))
    return text.replace(/,/g, '');
  return text;
}

export function dateText(value: CellValue, date1904: boolean) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 2958465
  ) {
    if (!date1904 && value === 60) return '';
    const epoch = date1904
      ? Date.UTC(1904, 0, 1)
      : Date.UTC(1899, 11, value < 60 ? 31 : 30);
    return new Date(epoch + value * 86_400_000).toISOString().split('T')[0];
  }
  if (value == null || (typeof value === 'string' && /^[\s—–-]*$/.test(value)))
    return null;
  if (typeof value !== 'string') return '';
  const text = value.trim();
  const local = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text);
  return local
    ? `${local[3]}-${local[2].padStart(2, '0')}-${local[1].padStart(2, '0')}`
    : text;
}

function normalizeBatchSize(text: string) {
  const compact = text.replace(
    /^\d{1,3}(?:\s+\d{3})+(?:[.,]\d+)?$/,
    (grouped) => grouped.replace(/\s/g, ''),
  );
  if (/^\d{1,3}(?:\.\d{3})+,\d+$/.test(compact))
    return compact.replace(/\./g, '');
  if (/^\d{1,3}(?:,\d{3})+\.\d+$/.test(compact))
    return compact.replace(/,/g, '');
  if (/^\d{1,3}(?:\.\d{3})+$/.test(compact)) {
    return compact.replace(/\./g, '');
  }
  if (/^\d{1,3}(?:,\d{3}){2,}$/.test(compact)) return compact.replace(/,/g, '');
  return compact;
}

function readOrderDate(
  sheet: Worksheet,
  dateRow: number | undefined,
  date1904: boolean,
) {
  if (dateRow === undefined) return null;
  const row = sheet.getRow(dateRow);
  const inline = cellText(row.getCell(2)).split(':').slice(1).join(':').trim();
  if (inline) return dateText(inline, date1904);
  for (const column of [3, 4, 5]) {
    const cell = row.getCell(column);
    if (cell.isMerged && cell.master.address !== cell.address) continue;
    const value = cellValue(cell);
    if (value != null && value !== '') return dateText(value, date1904);
  }
  return null;
}

export async function readProductionOrderWorkbook(buffer: Buffer) {
  const workbook = new Workbook();
  try {
    await workbook.xlsx.read(Readable.from([buffer]));
  } catch {
    throw new BadRequestException('Không thể đọc tệp Excel .xlsx.');
  }
  const [sheet] = workbook.worksheets;
  const date1904 = workbook.properties.date1904 ?? false;
  if (
    !sheet ||
    !label(sheet.getCell('A3').text).startsWith('lenh san xuat') ||
    !label(sheet.getCell('B9').text).startsWith('ma san pham') ||
    !['F8', 'G8'].some((address) =>
      label(sheet.getCell(address).master.text).startsWith('so lo san xuat'),
    )
  ) {
    throw new BadRequestException(
      'Sheet đầu tiên không đúng mẫu lệnh sản xuất.',
    );
  }

  let header: { row: number; expiry: number; actualExport: number; unit: number } | undefined;
  let productionDateRow: number | undefined;
  let expiryDateRow: number | undefined;
  let footerRow = sheet.rowCount + 1;
  sheet.eachRow((row, number) => {
    const first = label(row.getCell(1).master.text);
    const second = label(row.getCell(2).master.text);
    if (
      !header &&
      first.startsWith('stt') &&
      second.startsWith('nguyen lieu')
    ) {
      let expiry = 0;
      let actualExport = 0;
      let unit = 0;
      row.eachCell((cell, column) => {
        const heading = label(cell.master.text);
        if (/^(hsd\b|han su dung\b|expiry date\b)/.test(heading))
          expiry ||= column;
        if (/^(don vi|dvt|unit)\b/.test(heading)) unit ||= column;
        if (
          /^(so luong thuc xuat|sl thuc xuat|actual export quantity)\b/.test(
            heading,
          )
        )
          actualExport ||= column;
      });
      if (expiry) header = { row: number, expiry, actualExport, unit };
    }
    if (!header || number <= header.row) return;
    if (/^(nsx\b|ngay san xuat\b)/.test(second)) productionDateRow ??= number;
    if (/^(hd\b|hsd\b|han su dung\b)/.test(second)) expiryDateRow ??= number;
    let signature = false;
    if (!first && !second) {
      row.eachCell((cell) => {
        signature ||= /\bngay\s+\d+\s+thang\s+\d+\s+nam\b/.test(
          label(cell.master.text),
        );
      });
    }
    if (
      signature ||
      /^tinh ngay san xuat|^nguoi (thuc hien|kiem tra)/.test(second) ||
      productionDateRow === number ||
      expiryDateRow === number
    )
      footerRow = Math.min(footerRow, number);
  });
  if (!header)
    throw new BadRequestException(
      'Không tìm thấy tiêu đề bảng nguyên liệu trong sheet đầu tiên.',
    );
  const {
    row: materialHeaderRow,
    expiry: materialExpiryColumn,
    actualExport: materialActualExportColumn,
    unit: materialUnitColumn,
  } = header;

  const productCode = cellText(sheet.getCell('C9'));
  const productName = cellText(sheet.getCell('C8'));
  const typeLabel = label(cellText(sheet.getCell('C10')));
  const itemType = /^(btp|ban thanh pham|btp \(ban thanh pham\))$/.test(
    typeLabel,
  )
    ? 'BTP'
    : /^(tp|thanh pham|tp \(thanh pham\))$/.test(typeLabel)
      ? 'TP'
      : undefined;
  if (!productCode || productCode.length > 191)
    throw new BadRequestException('Kiểm tra mã sản phẩm ở ô C9.');

  const batchSizeRow = label(sheet.getCell('B10').master.text).startsWith(
    'co lo san xuat',
  )
    ? 10
    : 11;
  const batchSize = cellText(sheet.getCell(batchSizeRow, 3).master);
  const sizeAndUnit = /^([\d.,\s]+)(.*)$/.exec(batchSize);
  const order = workbookOrderSchema.safeParse({
    order_code: cellText(sheet.getCell('A5')).replace(/^số\s*[:：]\s*/iu, ''),
    batch_number: cellText(sheet.getCell('H8')),
    batch_size: normalizeBatchSize(sizeAndUnit?.[1].trim() ?? ''),
    unit:
      sizeAndUnit?.[2].trim() ||
      cellText(sheet.getCell(batchSizeRow, 4)) ||
      null,
    production_date: readOrderDate(sheet, productionDateRow, date1904),
    expiry_date: readOrderDate(sheet, expiryDateRow, date1904),
  });
  if (!order.success) {
    const fields = {
      order_code: 'mã lệnh (A5)',
      batch_number: 'số lô (H8)',
      batch_size: `cỡ lô (C${batchSizeRow})`,
      unit: `đơn vị cỡ lô (C${batchSizeRow})`,
      production_date: 'ngày sản xuất',
      expiry_date: 'hạn sử dụng',
    };
    const invalid = order.error.issues.map(
      ({ path }) => fields[path[0] as keyof typeof fields],
    );
    throw new BadRequestException(
      `Kiểm tra ${[...new Set(invalid)].join(', ')} trong sheet đầu tiên.`,
    );
  }

  const materials: z.output<typeof workbookMaterialSchema>[] = [];
  // The first imported row owns the quantity for all imported rows covered by the Excel cell.
  const quantityOwners = new Map<string, (typeof materials)[number]>();
  sheet.eachRow((row, number) => {
    if (
      number <= materialHeaderRow ||
      number >= footerRow ||
      row.getCell(1).master.address === `A${materialHeaderRow}`
    )
      return;
    const ordinalCell = materialCell(row, 1);
    const nameCell = materialCell(row, 2);
    const batchCell = materialCell(row, 3);
    const expiryCell = materialCell(row, materialExpiryColumn);
    const unitCell = materialUnitColumn ? materialCell(row, materialUnitColumn) : null;
    const quantityCell = materialActualExportColumn
      ? materialCell(row, materialActualExportColumn)
      : null;
    const name = nameCell ? cellText(nameCell) : '';
    const batch = batchCell ? cellText(batchCell) : '';
    const normalizedBatch = /^[—–-]$/.test(batch) ? '' : batch;
    const expiry = expiryCell
      ? dateText(cellValue(expiryCell), date1904)
      : null;
    const isOwnCell = (cell: Cell | null) =>
      cell !== null && Number(cell.row) === number;
    const hasOwnDetails =
      (isOwnCell(batchCell) && normalizedBatch) ||
      (isOwnCell(expiryCell) && expiry !== null) ||
      (name &&
        quantityCell &&
        isOwnCell(quantityCell) &&
        quantityCell.value != null);
    // Ignore blank slots pre-numbered in Excel and empty children of merged names.
    if (
      !hasOwnDetails &&
      !(
        name &&
        (isOwnCell(nameCell) || (isOwnCell(ordinalCell) && ordinalCell?.text))
      )
    )
      return;

    const owner = quantityCell && quantityOwners.get(quantityCell.address);
    const material = workbookMaterialSchema.safeParse({
      material_name: name,
      batch_number: normalizedBatch,
      expiry_date: expiry,
      unit: unitCell ? cellText(unitCell) : null,
      actual_export_quantity: owner ? null : quantityText(quantityCell),
    });
    if (!material.success)
      throw new BadRequestException(
        material.error.issues.some(({ path }) => path[0] === 'actual_export_quantity')
          ? `Kiểm tra số lượng thực xuất ở ô ${quantityCell?.address}. Nhập một giá trị số có tối đa 15 chữ số ở phần nguyên.`
          : `Kiểm tra thông tin nguyên liệu tại dòng ${number}.`,
      );
    if (materials.length >= maxMaterialRows)
      throw new BadRequestException(
        `Mỗi tệp chỉ được nhập tối đa ${maxMaterialRows} dòng nguyên liệu.`,
      );
    materials.push(material.data);
    if (owner) owner.actual_export_rows += 1;
    else if (quantityCell && material.data.actual_export_quantity != null)
      quantityOwners.set(quantityCell.address, material.data);
  });
  if (!materials.length)
    throw new BadRequestException('Sheet đầu tiên chưa có dòng nguyên liệu.');

  return {
    productCode,
    productName,
    ...(itemType ? { itemType } : {}),
    order: order.data,
    materials,
  };
}

export type ProductionOrderWorkbook = Awaited<
  ReturnType<typeof readProductionOrderWorkbook>
>;
