import { createReadStream, createWriteStream } from 'node:fs';
import { mkdtemp, rm, rmdir, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { ConflictException, Injectable, Logger } from '@nestjs/common';
import sharp from 'sharp';
import { PrismaService } from '../prisma.service';
import { ProductionOrdersService } from './production-orders.service';
import { ProductionPhotoStorageService } from './production-photo-storage.service';

const margin = 42;
const ink = '#17243a';
const muted = '#536278';
const line = '#dbe3ed';
const accent = '#1d4ed8';
const localDateTime = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'medium',
  timeZone: 'Asia/Ho_Chi_Minh',
});
const localNumber = new Intl.NumberFormat('vi-VN');

type Field = readonly [label: string, value: string | null];

function formatDate(value: string | null) {
  return value?.split('-').reverse().join('/') ?? null;
}

function formatQuantity(value: string) {
  const [whole, fraction] = value.split('.');
  return localNumber.format(BigInt(whole)) + (fraction ? `,${fraction}` : '');
}

function addPage(
  doc: PDFKit.PDFDocument,
  title: string,
  page: number,
  count: number,
) {
  doc.addPage();
  const width = doc.page.width - 2 * margin;
  doc
    .font('bold')
    .fontSize(11)
    .fillColor(accent)
    .text('ANVY EBR', margin, margin, { lineBreak: false });
  doc
    .moveTo(margin, margin + 24)
    .lineTo(margin + width, margin + 24)
    .lineWidth(1)
    .strokeColor(line)
    .stroke();
  doc
    .font('bold')
    .fontSize(23)
    .fillColor(ink)
    .text(title, margin, margin + 39, { width });
  const bottom = doc.page.height - 38;
  doc
    .moveTo(margin, bottom - 9)
    .lineTo(margin + width, bottom - 9)
    .strokeColor(line)
    .stroke();
  doc
    .font('regular')
    .fontSize(9)
    .fillColor(muted)
    .text(`Trang ${page} / ${count}`, margin, bottom, {
      width,
      align: 'right',
    });
}

function drawFields(
  doc: PDFKit.PDFDocument,
  fields: Field[],
  top: number,
  limit: number,
) {
  const width = doc.page.width - margin * 2;
  const labelWidth = 132;
  const valueWidth = width - labelWidth - 24;
  let size = 11;
  let heights: number[];
  do {
    doc.font('regular').fontSize(size);
    heights = fields.map(([, value]) =>
      Math.max(
        29,
        Math.ceil(doc.heightOfString(value || '-', { width: valueWidth })) + 14,
      ),
    );
    if (
      heights.reduce((total, height) => total + height, 0) <= limit - top ||
      size === 7
    )
      break;
    size -= 1;
  } while (size >= 7);

  let y = top;
  fields.forEach(([label, value], index) => {
    const height = heights[index];
    if (index % 2 === 0) doc.rect(margin, y, width, height).fill('#f4f7fb');
    doc
      .font('bold')
      .fontSize(size)
      .fillColor(muted)
      .text(label, margin + 12, y + 7, { width: labelWidth - 15 });
    doc
      .font('regular')
      .fillColor(ink)
      .text(value || '-', margin + labelWidth, y + 7, { width: valueWidth });
    y += height;
  });
  return y;
}

@Injectable()
export class WeighingReportService {
  private readonly logger = new Logger(WeighingReportService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: ProductionOrdersService,
    private readonly storage: ProductionPhotoStorageService,
  ) {}

  async export(orderId: number) {
    const order = await this.orders.get(orderId);
    const photos = await this.prisma.productionOrderWeighingPhotos.findMany({
      where: { material: { production_order_id: orderId } },
      orderBy: [{ material_id: 'asc' }, { created_at: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        weighing_id: true,
        created_at: true,
        photographer_name: true,
        material: {
          select: {
            id: true,
            material_name: true,
            batch_number: true,
            expiry_date: true,
          },
        },
      },
    });
    const { default: PDFDocument } = await import('pdfkit');
    const doc = new PDFDocument({
      size: 'A4',
      margin: 0,
      autoFirstPage: false,
      info: { Title: `Ảnh cân - ${order.batch_number}` },
    });
    doc.registerFont(
      'regular',
      join(__dirname, 'assets', 'NotoSans-Regular.ttf'),
    );
    doc.registerFont('bold', join(__dirname, 'assets', 'NotoSans-Bold.ttf'));
    const directory = await mkdtemp(join(tmpdir(), 'anvy-weighing-report-'));
    const file = join(directory, 'report.pdf');
    const clean = async () => {
      try {
        await rm(file, { force: true });
        await rmdir(directory);
      } catch {
        this.logger.warn('Could not remove the temporary weighing report.');
      }
    };
    const writing = pipeline(doc, createWriteStream(file)).then(
      () => null,
      (error: unknown) => error,
    );

    try {
      const pageCount = photos.length + 1;
      addPage(doc, 'Thông tin lô sản xuất', 1, pageCount);
      const bottom = drawFields(
        doc,
        [
          ['Tên sản phẩm', order.item.item_name],
          [
            'Mã sản phẩm',
            order.item.item_type
              ? `${order.item.item_code} (${order.item.item_type})`
              : order.item.item_code,
          ],
          ['Mã lệnh', order.order_code],
          ['Số lô', order.batch_number],
          ['Cỡ lô', formatQuantity(order.batch_size)],
          ['Đơn vị tính', order.unit],
          ['Ngày sản xuất', formatDate(order.production_date)],
          ['Hạn sử dụng', formatDate(order.expiry_date)],
          ['Người tạo', order.creator_name],
        ],
        137,
        doc.page.height - 100,
      );
      doc
        .font('regular')
        .fontSize(10)
        .fillColor(muted)
        .text(
          photos.length
            ? `Báo cáo gồm ${photos.length} ảnh cân nguyên liệu.`
            : 'Lô sản xuất này chưa có ảnh cân nguyên liệu.',
          margin,
          bottom + 20,
          { width: doc.page.width - margin * 2 },
        );

      let materialId: number | undefined;
      let previousWeighingId: string | undefined;
      let weighingNumber = 0;
      let page = 1;
      for (const photo of photos) {
        if (doc.destroyed)
          throw new Error('Could not write the weighing report.');
        const image =
          await this.prisma.productionOrderWeighingPhotos.findUnique({
            where: { id: photo.id, material_id: photo.material.id },
            select: { storage_key: true },
          });
        if (!image)
          throw new ConflictException(
            'Ảnh cân đã thay đổi trong lúc xuất PDF. Vui lòng thử lại.',
          );
        const { data } = await this.storage.read(image.storage_key);
        const jpeg = await sharp(data)
          .rotate()
          .resize({
            width: 2048,
            height: 2048,
            fit: 'inside',
            withoutEnlargement: true,
          })
          .flatten({ background: '#fff' })
          .jpeg({ quality: 92 })
          .toBuffer();

        if (materialId !== photo.material.id) {
          materialId = photo.material.id;
          previousWeighingId = undefined;
          weighingNumber = 0;
        }
        if (previousWeighingId !== photo.weighing_id) {
          previousWeighingId = photo.weighing_id;
          weighingNumber += 1;
        }
        addPage(doc, 'Ảnh cân nguyên liệu', ++page, pageCount);
        const imageTop =
          drawFields(
            doc,
            [
              ['Tên nguyên liệu', photo.material.material_name],
              ['Số lô nguyên liệu', photo.material.batch_number],
              [
                'Hạn sử dụng',
                formatDate(
                  photo.material.expiry_date?.toISOString().slice(0, 10) ??
                    null,
                ),
              ],
              [
                'Lần cân',
                `${weighingNumber} | ${localDateTime.format(photo.created_at)}`,
              ],
              ['Người chụp', photo.photographer_name ?? 'Chưa ghi nhận'],
            ],
            131,
            390,
          ) + 15;
        const width = doc.page.width - margin * 2;
        const height = doc.page.height - imageTop - 62;
        doc
          .roundedRect(margin, imageTop, width, height, 5)
          .lineWidth(1)
          .strokeColor(line)
          .stroke();
        doc.image(jpeg, margin + 8, imageTop + 8, {
          fit: [width - 16, height - 16],
          align: 'center',
          valign: 'center',
        });
      }
      doc.end();
      const error = await writing;
      if (error)
        throw new Error('Could not write the weighing report.', {
          cause: error,
        });

      const { size } = await stat(file);
      const stream = createReadStream(file);
      stream.once('close', () => {
        void clean();
      });
      const batch = order.batch_number
        .replace(/[^a-z0-9_-]+/gi, '-')
        .slice(0, 80);
      return { stream, size, filename: `anh-can-lo-${batch || orderId}.pdf` };
    } catch (error) {
      doc.destroy();
      await writing;
      await clean();
      throw error;
    }
  }
}
