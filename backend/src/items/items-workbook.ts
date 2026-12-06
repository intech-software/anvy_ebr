import { Readable } from 'node:stream';
import { BadRequestException } from '@nestjs/common';
import { Workbook, type CellValue, type Row } from 'exceljs';
import { itemInputSchema, type ItemInput } from './item-input.schema';

export const itemsWorkbookMime =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
export const maxItemsWorkbookBytes = 2 * 1024 * 1024;
export const maxItemsWorkbookRows = 500;

const columns = [
  { key: 'item_type', header: 'Loại hàng hoá', width: 18 },
  { key: 'item_code', header: 'Mã hàng', width: 22 },
  { key: 'item_name', header: 'Tên hàng', width: 42 },
  { key: 'unit', header: 'Đơn vị tính', width: 16 },
  { key: 'packaging_spec', header: 'Quy cách đóng gói', width: 27 },
  { key: 'carton_size', header: 'Cỡ thùng carton', width: 25 },
  { key: 'shelf_life_months', header: 'Hạn dùng (tháng)', width: 20 },
] as const;

export interface ItemWorkbookRow {
  number: number;
  item: ItemInput;
}

type WorkbookValues = Record<(typeof columns)[number]['key'], string>;

export type ItemWorkbookPreviewRow = {
  number: number;
  values: WorkbookValues;
} & (
  { item: ItemInput; error?: undefined } | { item?: undefined; error: string }
);

export async function createItemsWorkbook() {
  const workbook = new Workbook();
  const sheet = workbook.addWorksheet('Danh mục hàng hoá', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  sheet.columns = columns.map((column) => ({ ...column }));
  sheet.getColumn('item_code').numFmt = '@';
  sheet.getRow(1).eachCell((cell) => {
    cell.font = { bold: true };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF2F2F2' },
    };
  });
  return workbook.xlsx.writeBuffer();
}

function plainValue(value: CellValue) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return String(value);
  if (typeof value === 'object' && 'richText' in value) {
    return value.richText
      .map(({ text }) => text)
      .join('')
      .trim();
  }
  return null;
}

function hasExtraCells(row: Row) {
  let extra = false;
  row.eachCell((cell, column) => {
    if (column > columns.length && plainValue(cell.value) !== '') extra = true;
  });
  return extra;
}

export async function readItemsWorkbook(buffer: Buffer) {
  const workbook = new Workbook();
  try {
    await workbook.xlsx.read(Readable.from([buffer]));
  } catch {
    throw new BadRequestException(
      'Không thể đọc tệp Excel. Hãy dùng mẫu .xlsx đã tải xuống.',
    );
  }

  const [sheet] = workbook.worksheets;
  if (
    workbook.worksheets.length !== 1 ||
    !sheet ||
    hasExtraCells(sheet.getRow(1)) ||
    columns.some(
      ({ header }, index) =>
        plainValue(sheet.getCell(1, index + 1).value)?.normalize() !==
        header.normalize(),
    )
  ) {
    throw new BadRequestException(
      'Tiêu đề cột không khớp với mẫu Excel đã tải xuống.',
    );
  }

  const rows: ItemWorkbookPreviewRow[] = [];
  sheet.eachRow((row, number) => {
    if (number === 1) return;
    const values = columns.map((_, index) =>
      plainValue(row.getCell(index + 1).value),
    );
    const extra = hasExtraCells(row);
    if (!extra && values.every((value) => value === '')) return;
    if (rows.length >= maxItemsWorkbookRows) {
      throw new BadRequestException(
        `Mỗi tệp chỉ được nhập tối đa ${maxItemsWorkbookRows} dòng hàng hoá.`,
      );
    }
    const display = {
      number,
      values: Object.fromEntries(
        columns.map(({ key }, index) => [
          key,
          values[index]?.slice(0, 1000) ?? '',
        ]),
      ) as WorkbookValues,
    };
    if (extra || values.includes(null)) {
      const invalidColumns = columns
        .filter((_, index) => values[index] === null)
        .map(({ header }) => header);
      rows.push({
        ...display,
        error: extra
          ? 'Có dữ liệu ở ngoài các cột trong mẫu.'
          : `Chỉ nhập văn bản hoặc số ở cột ${invalidColumns.join(', ')}.`,
      });
      return;
    }

    const [type, code, name, unit, packaging, carton, shelfLife] = values;
    const parsed = itemInputSchema.safeParse({
      item_type: type?.toUpperCase() || null,
      item_code: code,
      item_name: name,
      unit,
      packaging_spec: packaging,
      carton_size: carton,
      shelf_life_months: shelfLife ? Number(shelfLife) : null,
    });
    if (!parsed.success) {
      const labels = parsed.error.issues
        .map(({ path }) => columns.find(({ key }) => key === path[0])?.header)
        .filter(Boolean);
      rows.push({
        ...display,
        error: `Kiểm tra giá trị ở cột ${labels.join(', ')}.`,
      });
      return;
    }
    rows.push({ ...display, item: parsed.data });
  });

  if (!rows.length)
    throw new BadRequestException('Tệp Excel chưa có dòng hàng hoá nào.');
  return rows;
}
