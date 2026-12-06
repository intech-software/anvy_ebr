import { Readable } from 'node:stream';
import { BadRequestException } from '@nestjs/common';
import { Workbook, type Cell, type CellValue, type Worksheet } from 'exceljs';
import { z } from 'zod';
import { materialSchema, orderSchema } from './production-order-input.schema';

export const maxProductionOrderWorkbookBytes = 2 * 1024 * 1024;
export const maxMaterialRows = 500;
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

function cellText(cell: Cell) {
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

function dateText(value: CellValue, date1904: boolean) {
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

function quantityText(text: string, batchSize = false) {
  const compact = text.replace(
    /^\d{1,3}(?:\s+\d{3})+(?:[.,]\d+)?$/,
    (grouped) => grouped.replace(/\s/g, ''),
  );
  if (/^\d{1,3}(?:\.\d{3})+,\d+$/.test(compact))
    return compact.replace(/\./g, '');
  if (/^\d{1,3}(?:,\d{3})+\.\d+$/.test(compact))
    return compact.replace(/,/g, '');
  if (
    /^\d{1,3}(?:\.\d{3}){2,}$/.test(compact) ||
    (batchSize && /^\d{1,3}\.\d{3}$/.test(compact))
  ) {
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
    !label(sheet.getCell('F8').text).startsWith('so lo san xuat')
  ) {
    throw new BadRequestException(
      'Sheet đầu tiên không đúng mẫu lệnh sản xuất.',
    );
  }

  let headerRow: number | undefined;
  let productionDateRow: number | undefined;
  let expiryDateRow: number | undefined;
  let footerRow = sheet.rowCount + 1;
  sheet.eachRow((row, number) => {
    const first = label(row.getCell(1).master.text);
    const second = label(row.getCell(2).master.text);
    if (
      !headerRow &&
      first.startsWith('stt') &&
      second.startsWith('nguyen lieu') &&
      label(row.getCell(5).master.text).startsWith('so luong dinh muc') &&
      label(row.getCell(6).master.text).startsWith('so luong thuc xuat')
    )
      headerRow = number;
    if (!headerRow || number <= headerRow) return;
    if (/^(nsx\b|ngay san xuat\b)/.test(second)) productionDateRow ??= number;
    if (/^(hd\b|hsd\b|han su dung\b)/.test(second)) expiryDateRow ??= number;
    const signature =
      !first &&
      !second &&
      /\bngay\s+\d+\s+thang\s+\d+\s+nam\b/.test(
        label(row.getCell(6).master.text),
      );
    if (
      signature ||
      /^tinh ngay san xuat|^nguoi (thuc hien|kiem tra)/.test(second) ||
      productionDateRow === number ||
      expiryDateRow === number
    )
      footerRow = Math.min(footerRow, number);
  });
  if (!headerRow)
    throw new BadRequestException(
      'Không tìm thấy tiêu đề bảng nguyên liệu trong sheet đầu tiên.',
    );
  const materialHeaderRow = headerRow;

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

  const batchSize = cellText(sheet.getCell('C11'));
  const sizeAndUnit = /^([\d.,\s]+)(.*)$/.exec(batchSize);
  const order = workbookOrderSchema.safeParse({
    order_code: cellText(sheet.getCell('A5')).replace(/^số\s*[:：]\s*/iu, ''),
    batch_number: cellText(sheet.getCell('H8')),
    batch_size: quantityText(sizeAndUnit?.[1].trim() ?? '', true),
    unit: sizeAndUnit?.[2].trim() || cellText(sheet.getCell('D11')) || null,
    production_date: readOrderDate(sheet, productionDateRow, date1904),
    expiry_date: readOrderDate(sheet, expiryDateRow, date1904),
  });
  if (!order.success) {
    const fields = {
      order_code: 'mã lệnh (A5)',
      batch_number: 'số lô (H8)',
      batch_size: 'cỡ lô (C11)',
      unit: 'đơn vị cỡ lô (C11)',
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

  const materials: (typeof materialSchema._output)[] = [];
  sheet.eachRow((row, number) => {
    if (
      number <= materialHeaderRow ||
      number >= footerRow ||
      row.getCell(1).master.address === `A${materialHeaderRow}`
    )
      return;
    const name = cellText(row.getCell(2));
    const batch = cellText(row.getCell(3));
    const unit = cellText(row.getCell(4));
    const planned = cellText(row.getCell(5));
    const actual = cellText(row.getCell(6));
    const expiry = dateText(cellValue(row.getCell(7)), date1904);
    const notes = cellText(row.getCell(8));
    if (
      ![
        row.getCell(1).master.text,
        name,
        batch,
        unit,
        planned,
        actual,
        expiry,
        notes,
      ].some(Boolean) &&
      expiry !== ''
    )
      return;

    const material = materialSchema.safeParse({
      material_name: name,
      batch_number: /^[—–-]$/.test(batch) ? '' : batch,
      unit,
      planned_quantity: quantityText(planned),
      actual_issued_quantity:
        !actual || /^[—–-]$/.test(actual) ? null : quantityText(actual),
      expiry_date: expiry,
      notes,
    });
    if (!material.success)
      throw new BadRequestException(
        `Kiểm tra tên, đơn vị, số lượng hoặc hạn sử dụng của nguyên liệu tại dòng ${number}.`,
      );
    if (materials.length >= maxMaterialRows)
      throw new BadRequestException(
        `Mỗi tệp chỉ được nhập tối đa ${maxMaterialRows} dòng nguyên liệu.`,
      );
    materials.push(material.data);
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
