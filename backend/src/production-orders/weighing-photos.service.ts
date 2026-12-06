import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma.service';

import { normalizeProductionPhotos } from './production-photo-upload';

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
    if (!files.length)
      throw new BadRequestException('Hãy chọn ít nhất một ảnh cân.');
    const material = await this.prisma.productionOrderMaterials.findUnique({
      where: { id: materialId, production_order_id: orderId },
      select: { id: true },
    });
    if (!material)
      throw new NotFoundException(
        'Không tìm thấy nguyên liệu trong lệnh sản xuất.',
      );

    const photos = await normalizeProductionPhotos(files);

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
                photo_data: photo,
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
