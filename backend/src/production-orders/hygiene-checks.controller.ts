import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Headers,
  Param,
  Query,
  Patch,
  Post,
  StreamableFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { AuthService } from '../auth/auth.service';
import { HygieneChecksService } from './hygiene-checks.service';
import { idSchema } from './production-order-input.schema';
import {
  maxProductionPhotos,
  productionPhotoUpload,
  ProductionPhotoUploadGuard,
  removeProductionPhotoUploads,
} from './production-photo-upload';

const fieldsSchema = z.object({
  object_name: z.string().trim().min(1).max(191),
  cleaning_type: z.enum([
    'START_BATCH',
    'START_SHIFT',
    'END_BATCH',
    'END_SHIFT',
  ]),
  status: z.enum(['CLEAN', 'NOT_CLEAN']),
  upload_id: z.uuid(),
});

function parseId(value: string) {
  const result = idSchema.safeParse(Number(value));
  if (!result.success)
    throw new BadRequestException('Đường dẫn kiểm tra vệ sinh không hợp lệ.');
  return result.data;
}

@Controller('production-orders/:orderId/hygiene-checks')
@ApiTags('Kiểm tra vệ sinh')
@ApiBearerAuth()
@UseGuards(ProductionPhotoUploadGuard)
export class HygieneChecksController {
  constructor(
    private readonly checks: HygieneChecksService,
    private readonly auth: AuthService,
  ) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  list(@Param('orderId') orderId: string) {
    return this.checks.list(parseId(orderId));
  }

  @Post()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FilesInterceptor('photos', maxProductionPhotos, productionPhotoUpload(4)),
  )
  create(
    @Param('orderId') orderId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    return this.save(orderId, authorization, body, files ?? []);
  }

  @Patch(':checkId')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FilesInterceptor('photos', maxProductionPhotos, productionPhotoUpload(4)),
  )
  update(
    @Param('orderId') orderId: string,
    @Param('checkId') checkId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    return this.save(orderId, authorization, body, files ?? [], checkId);
  }

  @Get(':checkId/photos/:photoId')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async photo(
    @Param('orderId') orderId: string,
    @Param('checkId') checkId: string,
    @Param('photoId') photoId: string,
    @Query('size') size?: string,
  ) {
    const { data, contentType, extension } = await this.checks.getPhoto(
      parseId(orderId),
      parseId(checkId),
      parseId(photoId),
      size === 'thumbnail',
    );
    return new StreamableFile(data, {
      type: contentType,
      disposition: `inline; filename="ve-sinh-${parseId(photoId)}.${extension}"`,
    });
  }

  private async save(
    orderId: string,
    authorization: string | undefined,
    body: unknown,
    files: Express.Multer.File[],
    checkId?: string,
  ) {
    try {
      const ids = z
        .tuple([idSchema, idSchema.optional()])
        .safeParse([
          Number(orderId),
          checkId === undefined ? undefined : Number(checkId),
        ]);
      const result = fieldsSchema.safeParse(body);
      if (!ids.success || !result.success)
        throw new BadRequestException('Vui lòng kiểm tra thông tin vệ sinh.');
      const { upload_id, ...input } = result.data;
      return await this.checks.save(
        ids.data[0],
        await this.auth.getSessionUserId(authorization),
        upload_id,
        input,
        files,
        ids.data[1],
      );
    } finally {
      await removeProductionPhotoUploads(files);
    }
  }
}
