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
import { AppearanceKind } from '@prisma/client';
import { z } from 'zod';
import { AuthService } from '../auth/auth.service';
import { AppearanceChecksService } from './appearance-checks.service';
import { idSchema } from './production-order-input.schema';
import {
  maxProductionPhotos,
  productionPhotoUpload,
  ProductionPhotoUploadGuard,
  removeProductionPhotoUploads,
} from './production-photo-upload';

const resultSchema = z.enum(['PASS', 'FAIL']);
const unitSchema = z.strictObject({
  upload_id: z.uuid(),
  unit_1_result: resultSchema,
  unit_2_result: resultSchema.optional(),
  unit_3_result: resultSchema.optional(),
  unit_4_result: resultSchema.optional(),
  unit_5_result: resultSchema.optional(),
  unit_6_result: resultSchema.optional(),
  unit_7_result: resultSchema.optional(),
  unit_8_result: resultSchema.optional(),
  unit_9_result: resultSchema.optional(),
  unit_10_result: resultSchema.optional(),
});
const createSchema = z.union([
  unitSchema.extend({
    kind: z.enum(AppearanceKind).exclude(['DATE_PRINT']),
    requirement: z.string().trim().min(1).max(500),
  }),
  z.strictObject({
    upload_id: z.uuid(),
    kind: z.literal('DATE_PRINT'),
    status: resultSchema,
  }),
]);
const fieldsSchema = z.union([
  unitSchema.strict(),
  z.strictObject({ upload_id: z.uuid(), status: resultSchema }),
]);

function parseId(value: string) {
  const result = idSchema.safeParse(Number(value));
  if (!result.success)
    throw new BadRequestException('Đường dẫn kiểm tra hình thức không hợp lệ.');
  return result.data;
}

@Controller('production-orders/:orderId/appearance-checks')
@ApiTags('Kiểm tra hình thức')
@ApiBearerAuth()
@UseGuards(ProductionPhotoUploadGuard)
export class AppearanceChecksController {
  constructor(
    private readonly checks: AppearanceChecksService,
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
    FilesInterceptor('photos', maxProductionPhotos, productionPhotoUpload(13)),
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
    FilesInterceptor('photos', maxProductionPhotos, productionPhotoUpload(11)),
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
      disposition: `inline; filename="hinh-thuc-${parseId(photoId)}.${extension}"`,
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
      const result = (
        checkId === undefined ? createSchema : fieldsSchema
      ).safeParse(body);
      if (!ids.success || !result.success)
        throw new BadRequestException('Vui lòng kiểm tra thông tin hình thức.');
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
