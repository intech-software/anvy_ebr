import { createReadStream, createWriteStream } from 'node:fs';
import { mkdtemp, rm, rmdir, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { AppearanceKind, EquipmentType } from '@prisma/client';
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

type ReportPhoto = { fields: Field[] } & (
  { storage_key: string } | { weighing: { id: number; material_id: number } }
);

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

  private async collectPhotos(
    orderId: number,
    features: Awaited<ReturnType<ProductionOrdersService['get']>>['features'],
  ) {
    const actions = features
      .filter((f) => f.kind === 'action' && f.enabled && f.section)
      .sort((a, b) => a.order - b.order);
    const groups = new Map(
      actions.map((f) => [
        f.key,
        { title: f.label, photos: [] as ReportPhoto[] },
      ]),
    );
    const where = { production_order_id: orderId };
    const orderBy = [{ created_at: 'asc' }, { id: 'asc' }] as const;
    const photos = {
      orderBy: { id: 'asc' },
      select: { storage_key: true },
    } as const;

    const weigh = groups.get('weigh');
    if (weigh) {
      const weighingPhotos =
        await this.prisma.productionOrderWeighingPhotos.findMany({
          where: { material: { production_order_id: orderId } },
          orderBy: [
            { material_id: 'asc' },
            { created_at: 'asc' },
            { id: 'asc' },
          ],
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

      let materialId: number | undefined;
      let previousWeighingId: string | undefined;
      let weighingNumber = 0;

      for (const photo of weighingPhotos) {
        if (materialId !== photo.material.id) {
          materialId = photo.material.id;
          previousWeighingId = undefined;
          weighingNumber = 0;
        }
        if (previousWeighingId !== photo.weighing_id) {
          previousWeighingId = photo.weighing_id;
          weighingNumber += 1;
        }

        weigh.photos.push({
          weighing: { id: photo.id, material_id: photo.material.id },
          fields: [
            ['Tên nguyên liệu', photo.material.material_name],
            ['Số lô nguyên liệu', photo.material.batch_number],
            [
              'Hạn sử dụng',
              formatDate(
                photo.material.expiry_date?.toISOString().slice(0, 10) ?? null,
              ),
            ],
            [
              'Lần cân',
              `${weighingNumber} | ${localDateTime.format(photo.created_at)}`,
            ],
            ['Người chụp', photo.photographer_name ?? 'Chưa ghi nhận'],
          ],
        });
      }
    }

    const hygiene = groups.get('hygiene');
    if (hygiene) {
      const checks = await this.prisma.productionOrderHygieneChecks.findMany({
        where,
        orderBy: [...orderBy],
        select: {
          object_name: true,
          checker_name: true,
          created_at: true,
          photos,
        },
      });
      for (const check of checks) {
        for (const photo of check.photos)
          hygiene.photos.push({
            ...photo,
            fields: [
              ['Đối tượng', check.object_name],
              ['Người kiểm tra', check.checker_name],
              ['Thời gian', localDateTime.format(check.created_at)],
            ],
          });
      }
    }

    const mixing = groups.get('mixing');
    if (mixing) {
      const images = await this.prisma.productionOrderMixingStepPhotos.findMany(
        {
          where: { step: { stage: { record: where } } },
          orderBy: [
            { step: { stage: { record_id: 'asc' } } },
            { step: { stage: { stage_order: 'asc' } } },
            { step: { step_order: 'asc' } },
            ...orderBy,
          ],
          select: {
            storage_key: true,
            created_at: true,
            photographer_name: true,
            step: {
              select: {
                step_name: true,
                stage: { select: { stage_name: true, record_id: true } },
              },
            },
          },
        },
      );
      for (const photo of images)
        mixing.photos.push({
          storage_key: photo.storage_key,
          fields: [
            ['Mã phiếu', String(photo.step.stage.record_id)],
            ['Công đoạn', photo.step.stage.stage_name],
            ['Bước', photo.step.step_name],
            ['Người chụp', photo.photographer_name],
            ['Thời gian', localDateTime.format(photo.created_at)],
          ],
        });
    }

    const equipment = Object.values(EquipmentType).filter((key) =>
      groups.has(key),
    );
    if (equipment.length) {
      const records =
        await this.prisma.productionOrderEquipmentParameters.findMany({
          where: { ...where, equipment_type: { in: equipment } },
          orderBy: [...orderBy],
          select: {
            equipment_type: true,
            created_by_name: true,
            created_at: true,
            photos,
          },
        });
      for (const record of records) {
        for (const photo of record.photos)
          groups.get(record.equipment_type)?.photos.push({
            ...photo,
            fields: [
              ['Người tạo', record.created_by_name],
              ['Thời gian', localDateTime.format(record.created_at)],
            ],
          });
      }
    }

    const kinds = Object.values(AppearanceKind).filter((key) =>
      groups.has(key),
    );
    if (kinds.length) {
      const checks = await this.prisma.productionOrderAppearanceChecks.findMany(
        {
          where: { ...where, kind: { in: kinds } },
          orderBy: [...orderBy],
          select: { kind: true, checker_name: true, created_at: true, photos },
        },
      );
      for (const check of checks) {
        for (const photo of check.photos)
          groups.get(check.kind)?.photos.push({
            ...photo,
            fields: [
              ['Người kiểm tra', check.checker_name],
              ['Thời gian', localDateTime.format(check.created_at)],
            ],
          });
      }
    }
    return Array.from(groups.values()).flatMap(({ title, photos }) =>
      photos.map((photo) => ({ ...photo, title })),
    );
  }

  async export(orderId: number) {
    const order = await this.orders.get(orderId);
    const photos = await this.collectPhotos(orderId, order.features);
    const { default: PDFDocument } = await import('pdfkit');
    const doc = new PDFDocument({
      size: 'A4',
      margin: 0,
      autoFirstPage: false,
      info: { Title: `Ảnh sản xuất - ${order.batch_number}` },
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
          ['Mã sản phẩm', order.item.item_code],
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
            ? `Báo cáo gồm ${photos.length} ảnh sản xuất.`
            : 'Lô sản xuất này chưa có ảnh ở các mục được bật.',
          margin,
          bottom + 20,
          { width: doc.page.width - margin * 2 },
        );

      let page = 1;
      for (const photo of photos) {
        if (doc.destroyed)
          throw new Error('Could not write the weighing report.');
        const image =
          'weighing' in photo
            ? await this.prisma.productionOrderWeighingPhotos.findUnique({
                where: photo.weighing,
                select: { storage_key: true },
              })
            : photo;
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

        addPage(doc, photo.title, ++page, pageCount);
        const imageTop = drawFields(doc, photo.fields, 131, 390) + 15;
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
      return {
        stream,
        size,
        filename: `anh-san-xuat-lo-${batch || orderId}.pdf`,
      };
    } catch (error) {
      doc.destroy();
      await writing;
      await clean();
      throw error;
    }
  }
}
