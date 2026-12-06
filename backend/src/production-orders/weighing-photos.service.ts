import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import sharp from 'sharp';
import { PrismaService } from '../prisma.service';

export const maxWeighingPhotos = 20;
export const maxWeighingPhotoBytes = 20 * 1024 * 1024;
const photoSummary = {
  id: true,
  weighing_id: true,
  created_at: true,
  photographer_name: true,
} satisfies Prisma.ProductionOrderWeighingPhotosSelect;

@Injectable()
export class WeighingPhotosService {
  constructor(private readonly prisma: PrismaService) {}

  async list(orderId: number, materialId: number) {
    const material = await this.prisma.productionOrderMaterials.findUnique({
      where: { id: materialId, production_order_id: orderId },
      select: {
        weighingPhotos: {
          select: photoSummary,
          orderBy: [{ created_at: 'desc' }, { id: 'asc' }],
        },
      },
    });
    if (!material)
      throw new NotFoundException(
        'Không tìm thấy nguyên liệu trong lệnh sản xuất.',
      );
    return material.weighingPhotos;
  }

  async add(
    orderId: number,
    materialId: number,
    weighingId: string,
    photographerId: number,
    files: Express.Multer.File[],
  ) {
    if (
      !files.length ||
      files.length > maxWeighingPhotos ||
      files.some((file) => !file.size || file.size > maxWeighingPhotoBytes)
    ) {
      throw new BadRequestException(
        'Chọn tối đa 20 ảnh, mỗi ảnh không vượt quá 20 MB.',
      );
    }
    const material = await this.prisma.productionOrderMaterials.findUnique({
      where: { id: materialId, production_order_id: orderId },
      select: { id: true },
    });
    if (!material)
      throw new NotFoundException(
        'Không tìm thấy nguyên liệu trong lệnh sản xuất.',
      );

    const photos: Buffer[] = [];
    for (const file of files) {
      try {
        const image = sharp(file.path, { limitInputPixels: 50_000_000 });
        const { format } = await image.metadata();
        if (format !== 'jpeg' && format !== 'png' && format !== 'webp') {
          throw new Error('Unsupported photo format');
        }
        photos.push(
          await image
            .rotate()
            .resize({
              width: 2048,
              height: 2048,
              fit: 'inside',
              withoutEnlargement: true,
            })
            .webp({ quality: 88 })
            .toBuffer(),
        );
      } catch {
        throw new BadRequestException(
          'Ảnh phải là tệp JPG, PNG hoặc WebP hợp lệ.',
        );
      }
    }

    const createdAt = new Date();
    return this.prisma.$transaction(
      async (tx) => {
        const [locked] = await tx.$queryRaw<{ id: number }[]>`
        SELECT id FROM production_order_materials WHERE id = ${materialId} AND production_order_id = ${orderId} FOR UPDATE
      `;
        if (!locked)
          throw new NotFoundException('Nguyên liệu không còn tồn tại.');
        const photographer = await tx.users.findUnique({
          where: { id: photographerId },
          select: { name: true, username: true },
        });
        if (!photographer) throw new UnauthorizedException();

        // A retry from the same form should return the original weighing instead of creating another.
        const previous = await tx.productionOrderWeighingPhotos.findMany({
          where: { material_id: materialId, weighing_id: weighingId },
          select: photoSummary,
          orderBy: { id: 'asc' },
        });
        if (previous.length) return previous;

        return Promise.all(
          photos.map((photo) =>
            tx.productionOrderWeighingPhotos.create({
              data: {
                material_id: materialId,
                weighing_id: weighingId,
                created_at: createdAt,
                photographer_id: photographerId,
                photographer_name:
                  photographer.name?.trim() || photographer.username,
                photo_data: new Uint8Array(photo),
              },
              select: photoSummary,
            }),
          ),
        );
      },
      { timeout: 15_000 },
    );
  }

  async get(orderId: number, materialId: number, photoId: number) {
    const photo = await this.prisma.productionOrderWeighingPhotos.findUnique({
      where: {
        id: photoId,
        material_id: materialId,
        material: { production_order_id: orderId },
      },
      select: { photo_data: true },
    });
    if (!photo)
      throw new NotFoundException('Không tìm thấy ảnh cân của nguyên liệu.');
    return photo.photo_data;
  }
}
