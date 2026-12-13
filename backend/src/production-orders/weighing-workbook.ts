import { Readable } from 'node:stream';
import { BadRequestException } from '@nestjs/common';
import { Workbook } from 'exceljs';
import { z } from 'zod';
import {
  cellText,
  dateText,
  maxMaterialRows,
  quantityText,
  workbookMaterialSchema,
} from './production-order-workbook';

export const maxWeighingWorkbookBytes = 2 * 1024 * 1024;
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
  const materials: z.output<typeof workbookMaterialSchema>[] = [];
  const quantityOwners = new Map<string, (typeof materials)[number]>();
  sheet.eachRow((row, number) => {
    let hasOwnData = false;
    row.eachCell((cell, column) => {
      const master = cell.master;
      if (
        cell.isMerged &&
        (number === 1 ||
          master.col !== cell.col ||
          (column !== 1 && column !== 3))
      ) {
        throw new BadRequestException(
          `Ô ${cell.address} không hợp lệ. Chỉ được gộp dọc các ô dữ liệu trong cột Tên nguyên liệu và Số lượng thực xuất.`,
        );
      }
      const value = master.value;
      if (value == null || (typeof value === 'string' && !value.trim())) return;
      if (column > columns.length) {
        throw new BadRequestException(
          `Dòng ${number} có dữ liệu ngoài các cột của mẫu.`,
        );
      }
      if (
        typeof value === 'object' &&
        ('formula' in value || 'sharedFormula' in value)
      ) {
        throw new BadRequestException(
          `Ô ${master.address} phải chứa giá trị trực tiếp.`,
        );
      }
      hasOwnData ||= master.address === cell.address;
    });
    if (number === 1 || !hasOwnData) return;
    if (materials.length >= maxMaterialRows) {
      throw new BadRequestException(
        `Mỗi tệp chỉ được nhập tối đa ${maxMaterialRows} dòng nguyên liệu.`,
      );
    }
    const quantityCell = row.getCell(3).master;
    const quantityOwner = quantityOwners.get(quantityCell.address);
    const material = workbookMaterialSchema.safeParse({
      material_name: cellText(row.getCell(1).master),
      batch_number: cellText(row.getCell(2)),
      actual_export_quantity: quantityOwner ? null : quantityText(quantityCell),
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
    if (quantityOwner) quantityOwner.actual_export_rows += 1;
    else if (
      quantityCell.isMerged &&
      material.data.actual_export_quantity != null
    )
      quantityOwners.set(quantityCell.address, material.data);
  });
  if (!materials.length) {
    throw new BadRequestException('Tệp Excel chưa có dòng nguyên liệu nào.');
  }
  return materials;
}
