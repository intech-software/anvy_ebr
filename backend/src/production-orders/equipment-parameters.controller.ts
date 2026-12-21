import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Headers,
  Param,
  Query,
  Post,
  StreamableFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { EquipmentType } from '@prisma/client';
import { z } from 'zod';
import { AuthService } from '../auth/auth.service';
import { EquipmentParametersService } from './equipment-parameters.service';
import { idSchema } from './production-order-input.schema';
import {
  maxProductionPhotos,
  productionPhotoUpload,
  ProductionPhotoUploadGuard,
  removeProductionPhotoUploads,
} from './production-photo-upload';

const fieldsSchema = z.strictObject({
  upload_id: z.uuid(),
  equipment_type: z.enum(EquipmentType),
  parameters: z.string().trim().max(10000).optional(),
});

function parseId(value: string) {
  const result = idSchema.safeParse(Number(value));
  if (!result.success)
    throw new BadRequestException('Đường dẫn thông số thiết bị không hợp lệ.');
  return result.data;
}

@Controller('production-orders/:orderId/equipment-parameters')
@ApiTags('Thông số thiết bị')
@ApiBearerAuth()
@UseGuards(ProductionPhotoUploadGuard)
export class EquipmentParametersController {
  constructor(
    private readonly records: EquipmentParametersService,
    private readonly auth: AuthService,
  ) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  list(@Param('orderId') orderId: string) {
    return this.records.list(parseId(orderId));
  }

  @Post()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FilesInterceptor('photos', maxProductionPhotos, productionPhotoUpload(3)),
  )
  async create(
    @Param('orderId') orderId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    const uploads = files ?? [];
    try {
      const result = fieldsSchema.safeParse(body);
      if (!result.success)
        throw new BadRequestException('Thông số thiết bị không hợp lệ.');
      const { upload_id, equipment_type, parameters } = result.data;
      if (!parameters && !uploads.length)
        throw new BadRequestException(
          'Hãy nhập thông số hoặc chụp ảnh thiết bị.',
        );
      return await this.records.save(
        parseId(orderId),
        await this.auth.getSessionUserId(authorization),
        upload_id,
        equipment_type,
        parameters || null,
        uploads,
      );
    } finally {
      await removeProductionPhotoUploads(uploads);
    }
  }

  @Get(':recordId/photos/:photoId')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async photo(
    @Param('orderId') orderId: string,
    @Param('recordId') recordId: string,
    @Param('photoId') photoId: string,
    @Query('size') size?: string,
  ) {
    const { data, contentType, extension } = await this.records.getPhoto(
      parseId(orderId),
      parseId(recordId),
      parseId(photoId),
      size === 'thumbnail',
    );
    return new StreamableFile(data, {
      type: contentType,
      disposition: `inline; filename="thong-so-${parseId(photoId)}.${extension}"`,
    });
  }
}
