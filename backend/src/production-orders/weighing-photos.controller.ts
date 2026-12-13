import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Headers,
  HttpCode,
  Param,
  Query,
  Post,
  StreamableFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { AuthService } from '../auth/auth.service';
import { idSchema } from './production-order-input.schema';
import {
  maxProductionPhotos,
  productionPhotoUpload,
  ProductionPhotoUploadGuard,
  removeProductionPhotoUploads,
} from './production-photo-upload';
import { WeighingPhotosService } from './weighing-photos.service';

function parseId(value: string) {
  const id = idSchema.safeParse(Number(value));
  if (!id.success)
    throw new BadRequestException('Đường dẫn ảnh cân không hợp lệ.');
  return id.data;
}

@Controller('production-orders/:orderId/materials/:materialId/photos')
@ApiTags('Ảnh cân')
@ApiBearerAuth()
export class WeighingPhotosController {
  constructor(
    private readonly auth: AuthService,
    private readonly photos: WeighingPhotosService,
  ) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  async list(
    @Param('orderId') orderId: string,
    @Param('materialId') materialId: string,
    @Headers('authorization') authorization?: string,
  ) {
    await this.auth.getSessionUser(authorization);
    return this.photos.list(parseId(orderId), parseId(materialId));
  }

  @Post()
  @UseGuards(ProductionPhotoUploadGuard)
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['weighing_id', 'photos'],
      properties: {
        weighing_id: { type: 'string', format: 'uuid' },
        photos: { type: 'array', items: { type: 'string', format: 'binary' } },
      },
    },
  })
  @UseInterceptors(
    FilesInterceptor('photos', maxProductionPhotos, productionPhotoUpload(1)),
  )
  async add(
    @Param('orderId') orderId: string,
    @Param('materialId') materialId: string,
    @Body('weighing_id') weighingId: unknown,
    @UploadedFiles() files: Express.Multer.File[] | undefined,
    @Headers('authorization') authorization?: string,
  ) {
    try {
      const photographerId = await this.auth.getSessionUserId(authorization);
      const id = z.uuid().safeParse(weighingId);
      if (!id.success)
        throw new BadRequestException('Mã lần cân không hợp lệ.');
      return await this.photos.add(
        parseId(orderId),
        parseId(materialId),
        id.data,
        photographerId,
        files ?? [],
      );
    } finally {
      await removeProductionPhotoUploads(files ?? []);
    }
  }

  @Get(':photoId')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async get(
    @Param('orderId') orderId: string,
    @Param('materialId') materialId: string,
    @Param('photoId') photoId: string,
    @Query('size') size?: string,
    @Headers('authorization') authorization?: string,
  ) {
    await this.auth.getSessionUser(authorization);
    const { data, contentType, extension } = await this.photos.get(
      parseId(orderId),
      parseId(materialId),
      parseId(photoId),
      size === 'thumbnail',
    );
    return new StreamableFile(data, {
      type: contentType,
      disposition: `inline; filename="anh-can-${parseId(photoId)}.${extension}"`,
    });
  }

  @Delete(':photoId')
  @HttpCode(204)
  async delete(
    @Param('orderId') orderId: string,
    @Param('materialId') materialId: string,
    @Param('photoId') photoId: string,
    @Headers('authorization') authorization?: string,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    await this.photos.delete(
      parseId(orderId),
      parseId(materialId),
      parseId(photoId),
      actorId,
    );
  }
}
