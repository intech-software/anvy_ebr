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
  Patch,
  Post,
  Query,
  StreamableFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { AuthService } from '../auth/auth.service';
import { MixingRecordsService } from './mixing-records.service';
import { idSchema } from './production-order-input.schema';
import {
  maxProductionPhotos,
  productionPhotoUpload,
  ProductionPhotoUploadGuard,
  removeProductionPhotoUploads,
} from './production-photo-upload';

const createSchema = z.object({
  template_id: idSchema,
  submission_id: z.uuid(),
});
const pathId = z.coerce.number().pipe(idSchema);
function parseId(value: string) {
  const result = pathId.safeParse(value);
  if (!result.success)
    throw new BadRequestException('Đường dẫn phiếu pha chế không hợp lệ.');
  return result.data;
}

@Controller('production-orders/:orderId/mixing-records')
@ApiTags('Phiếu pha chế')
@ApiBearerAuth()
@UseGuards(ProductionPhotoUploadGuard)
export class MixingRecordsController {
  constructor(
    private readonly records: MixingRecordsService,
    private readonly auth: AuthService,
  ) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  list(@Param('orderId') orderId: string) {
    return this.records.list(parseId(orderId));
  }

  @Get(':recordId')
  @Header('Cache-Control', 'private, no-store')
  get(@Param('orderId') orderId: string, @Param('recordId') recordId: string) {
    return this.records.get(parseId(orderId), parseId(recordId));
  }

  @Post()
  @Header('Cache-Control', 'private, no-store')
  async create(
    @Param('orderId') orderId: string,
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    const data = createSchema.safeParse(body);
    if (!data.success)
      throw new BadRequestException('Vui lòng chọn biểu mẫu pha chế hợp lệ.');
    return this.records.create(
      parseId(orderId),
      data.data.template_id,
      data.data.submission_id,
      await this.auth.getSessionUserId(authorization),
    );
  }

  @Delete(':recordId')
  @HttpCode(204)
  async delete(
    @Param('orderId') orderId: string,
    @Param('recordId') recordId: string,
    @Headers('authorization') authorization?: string,
  ) {
    await this.records.delete(
      parseId(orderId),
      parseId(recordId),
      await this.auth.getSessionUserId(authorization),
    );
  }

  @Patch(':recordId/complete')
  @HttpCode(204)
  @Header('Cache-Control', 'private, no-store')
  async complete(
    @Param('orderId') orderId: string,
    @Param('recordId') recordId: string,
    @Headers('authorization') authorization?: string,
  ) {
    await this.records.complete(
      parseId(orderId),
      parseId(recordId),
      await this.auth.getSessionUserId(authorization),
    );
  }

  @Post(':recordId/steps/:stepId/photos')
  @UseInterceptors(
    FilesInterceptor('photos', maxProductionPhotos, productionPhotoUpload(1)),
  )
  async addPhotos(
    @Param('orderId') orderId: string,
    @Param('recordId') recordId: string,
    @Param('stepId') stepId: string,
    @Body('upload_id') rawUploadId: unknown,
    @UploadedFiles() files: Express.Multer.File[] | undefined,
    @Headers('authorization') authorization?: string,
  ) {
    try {
      const upload = z.uuid().safeParse(rawUploadId);
      if (!upload.success)
        throw new BadRequestException('Mã tải ảnh không hợp lệ.');
      return await this.records.addPhotos(
        parseId(orderId),
        parseId(recordId),
        parseId(stepId),
        upload.data,
        await this.auth.getSessionUserId(authorization),
        files ?? [],
      );
    } finally {
      await removeProductionPhotoUploads(files ?? []);
    }
  }

  @Get(':recordId/steps/:stepId/photos/:photoId')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async photo(
    @Param('orderId') orderId: string,
    @Param('recordId') recordId: string,
    @Param('stepId') stepId: string,
    @Param('photoId') photoId: string,
    @Query('size') size?: string,
  ) {
    const id = parseId(photoId);
    const photo = await this.records.getPhoto(
      parseId(orderId),
      parseId(recordId),
      parseId(stepId),
      id,
      size === 'thumbnail',
    );
    return new StreamableFile(photo.data, {
      type: photo.contentType,
      disposition: `inline; filename="anh-pha-che-${id}.${photo.extension}"`,
    });
  }
}
