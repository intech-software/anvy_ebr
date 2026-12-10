import { Readable } from 'node:stream';
import { BadRequestException } from '@nestjs/common';
import { Workbook } from 'exceljs';
import { z } from 'zod';
import { materialSchema } from './production-order-input.schema';
import {
  cellText,
  dateText,
  maxMaterialRows,
  quantityText,
} from './production-order-workbook';

export const weighingWorkbookFilename = 'mau-phieu-can.xlsx';
export const weighingWorkbookMime =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const columns = [
  { key: 'material_name', header: 'Tên nguyên liệu', width: 40 },
  { key: 'batch_number', header: 'Số lô', width: 23 },
  { key: 'actual_export_quantity', header: 'Số lượng thực xuất', width: 23 },
  { key: 'unit', header: 'Đơn vị tính', width: 17 },
  { key: 'expiry_date', header: 'Hạn sử dụng', width: 18 },
] as const;

export async function createWeighingWorkbook() {
  const workbook = new Workbook();
  const sheet = workbook.addWorksheet('Phiếu cân', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  sheet.columns = columns.map((column) => ({ ...column }));
  sheet.getColumn('batch_number').numFmt = '@';
  sheet.getColumn('expiry_date').numFmt = 'dd/mm/yyyy';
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

export async function readWeighingWorkbook(buffer: Buffer) {
  const workbook = new Workbook();
  try {
    await workbook.xlsx.read(Readable.from([buffer]));
  } catch {
    throw new BadRequestException('Không thể đọc tệp Excel .xlsx.');
  }
  const [sheet] = workbook.worksheets;
  if (
    workbook.worksheets.length !== 1 ||
    !sheet ||
    columns.some(
      ({ header }, index) =>
        sheet
          .getCell(1, index + 1)
          .text.trim()
          .normalize() !== header,
    )
  ) {
    throw new BadRequestException(
      'Tiêu đề cột không khớp với mẫu Excel phiếu cân.',
    );
  }
  const materials: z.output<typeof materialSchema>[] = [];
  sheet.eachRow((row, number) => {
    let hasData = false;
    row.eachCell((cell, column) => {
      const value = cell.value;
      if (value == null || (typeof value === 'string' && !value.trim())) return;
      if (column > columns.length) {
        throw new BadRequestException(
          `Dòng ${number} có dữ liệu ngoài các cột của mẫu.`,
        );
      }
      if (
        cell.isMerged ||
        (typeof value === 'object' &&
          ('formula' in value || 'sharedFormula' in value))
      ) {
        throw new BadRequestException(
          `Ô ${cell.address} phải chứa giá trị trực tiếp và không được gộp ô.`,
        );
      }
      hasData = true;
    });
    if (number === 1 || !hasData) return;
    if (materials.length >= maxMaterialRows) {
      throw new BadRequestException(
        `Mỗi tệp chỉ được nhập tối đa ${maxMaterialRows} dòng nguyên liệu.`,
      );
    }
    const material = materialSchema.safeParse({
      material_name: cellText(row.getCell(1)),
      batch_number: cellText(row.getCell(2)),
      actual_export_quantity: quantityText(row.getCell(3)),
      unit: cellText(row.getCell(4)),
      expiry_date: dateText(
        row.getCell(5).value,
        workbook.properties.date1904 ?? false,
      ),
    });
    if (!material.success) {
      const labels = columns
        .filter(({ key }) =>
          material.error.issues.some(({ path }) => path[0] === key),
        )
        .map(({ header }) => header);
      throw new BadRequestException(
        `Dòng ${number}: kiểm tra giá trị ở cột ${labels.join(', ')}.`,
      );
    }
    materials.push(material.data);
  });
  if (!materials.length) {
    throw new BadRequestException('Tệp Excel chưa có dòng nguyên liệu nào.');
  }
  return materials;
}
