import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import {
  BadRequestException,
  Body,
  CanActivate,
  Controller,
  ExecutionContext,
  Get,
  Header,
  Headers,
  Injectable,
  Param,
  Post,
  StreamableFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { z } from 'zod';
import { AuthService } from '../auth/auth.service';
import { idSchema } from './production-order-input.schema';
import {
  maxWeighingPhotoBytes,
  maxWeighingPhotos,
  WeighingPhotosService,
} from './weighing-photos.service';

@Injectable()
export class WeighingPhotoUploadGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>();
    await this.auth.getSessionUser(request.headers.authorization);
    return true;
  }
}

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
  @UseGuards(WeighingPhotoUploadGuard)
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
    FilesInterceptor('photos', maxWeighingPhotos, {
      dest: tmpdir(),
      limits: {
        fileSize: maxWeighingPhotoBytes + 1,
        files: maxWeighingPhotos,
        fields: 1,
        fieldSize: 64,
      },
    }),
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
      await Promise.allSettled(
        (files ?? []).map(({ path }) => rm(path, { force: true })),
      );
    }
  }

  @Get(':photoId')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async get(
    @Param('orderId') orderId: string,
    @Param('materialId') materialId: string,
    @Param('photoId') photoId: string,
    @Headers('authorization') authorization?: string,
  ) {
    await this.auth.getSessionUser(authorization);
    return new StreamableFile(
      await this.photos.get(
        parseId(orderId),
        parseId(materialId),
        parseId(photoId),
      ),
      { type: 'image/webp' },
    );
  }
}
