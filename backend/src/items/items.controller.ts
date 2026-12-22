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
  ParseIntPipe,
  Patch,
  Post,
  Query,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { z } from 'zod';
import { AuthService } from '../auth/auth.service';
import {
  ImportPreviewToken,
  maxImportPreviewTokenBytes,
} from '../import-preview-token';
import {
  ItemListResponse,
  ItemRequest,
  ItemResponse,
} from '../swagger/api-models';
import { ItemSessionGuard } from './item-session.guard';
import { featureMutation } from './item-features';
import { itemInputSchema } from './item-input.schema';
import {
  createItemsWorkbook,
  itemsWorkbookMime,
  maxItemsWorkbookBytes,
  maxItemsWorkbookRows,
  readItemsWorkbook,
} from './items-workbook';
import { ItemsService, itemPageSize } from './items.service';
import {
  copyMixingActivityTemplateInput,
  mixingActivityTemplateInput,
} from './mixing-activity-template.schema';
import {
  mixingStageOperation,
  mixingStageStepInput,
  mixingStageStepMutation,
} from './mixing-activity-stage.schema';

const filtersSchema = z.object({
  codePrefix: z
    .string()
    .regex(/^[A-Z]{1,191}$/)
    .optional(),
  q: z.string().trim().max(191).default(''),
  name: z.string().trim().max(191).default(''),
  unit: z.string().trim().max(191).default(''),
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(Math.floor(2147483647 / itemPageSize))
    .default(1),
});

const importTokenSchema = z.object({
  rows: z
    .array(z.object({ number: z.number().int().min(2), item: itemInputSchema }))
    .min(1)
    .max(maxItemsWorkbookRows),
});

@Controller('items')
@UseGuards(ItemSessionGuard)
@ApiTags('Danh mục hàng hoá')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Phiên đăng nhập không hợp lệ.' })
export class ItemsController {
  private readonly importToken: ImportPreviewToken;

  constructor(
    private readonly items: ItemsService,
    private readonly auth: AuthService,
    config: ConfigService,
  ) {
    this.importToken = new ImportPreviewToken(config, 'items-by-code');
  }

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Lấy danh sách hàng hoá' })
  @ApiQuery({
    name: 'q',
    required: false,
    type: String,
    description: 'Tìm theo mã hoặc tên hàng.',
  })
  @ApiQuery({
    name: 'name',
    required: false,
    type: String,
    description: 'Tìm theo tên hàng.',
  })
  @ApiQuery({
    name: 'unit',
    required: false,
    type: String,
    description: 'Tìm theo đơn vị tính.',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    schema: { type: 'integer', minimum: 1, default: 1 },
    description: `Số trang. Mỗi trang có tối đa ${itemPageSize} hàng hoá.`,
  })
  @ApiOkResponse({ type: ItemListResponse })
  @ApiBadRequestResponse({ description: 'Tham số danh sách không hợp lệ.' })
  async list(@Query() query: unknown) {
    const filters = filtersSchema.safeParse(query);
    if (!filters.success) throw new BadRequestException('Invalid item filters');
    const result = await this.items.list(filters.data);
    return {
      ...result,
      // Retain the response shape for clients that still read these flags.
      actions: { canCreate: true, canUpdate: true, canDelete: true },
    };
  }

  @Get('template')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Tải mẫu Excel danh mục hàng hoá' })
  async template() {
    return new StreamableFile(Buffer.from(await createItemsWorkbook()), {
      type: itemsWorkbookMime,
      disposition: 'attachment; filename="mau-danh-muc-hang-hoa.xlsx"',
    });
  }

  @Post('import/preview')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Xem trước danh mục hàng hoá từ Excel' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: maxItemsWorkbookBytes + 1, files: 1, fields: 0 },
    }),
  )
  async previewWorkbook(
    @Headers('authorization') authorization: string | undefined,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (
      !file?.size ||
      file.size > maxItemsWorkbookBytes ||
      !/\.xlsx$/i.test(file.originalname)
    ) {
      throw new BadRequestException(
        'Vui lòng chọn một tệp Excel .xlsx tối đa 2 MB.',
      );
    }
    const actorId = await this.auth.getSessionUserId(authorization);
    const { preview, eligible } = await this.items.previewImport(
      await readItemsWorkbook(file.buffer),
    );
    const token = eligible.length
      ? this.importToken.issue(actorId, { rows: eligible })
      : null;
    return { rows: preview, token };
  }

  @Post('import')
  @ApiOperation({ summary: 'Xác nhận nhập các hàng hoá hợp lệ đã xem trước' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['token'],
      properties: { token: { type: 'string' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { files: 0, fields: 1, fieldSize: maxImportPreviewTokenBytes },
    }),
  )
  async importWorkbook(
    @Headers('authorization') authorization: string | undefined,
    @Body('token') token: unknown,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    return this.items.importRows(
      actorId,
      this.importToken.verify(actorId, token, importTokenSchema).rows,
    );
  }

  @Get('mixing-activity-templates')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Tìm biểu mẫu pha chế để sao chép' })
  listMixingTemplateSources(@Query() query: unknown) {
    const parsed = filtersSchema.safeParse(query);
    if (!parsed.success)
      throw new BadRequestException('Bộ lọc biểu mẫu không hợp lệ.');
    return this.items.listMixingTemplateSources(
      parsed.data.q,
      parsed.data.page,
    );
  }

  @Post(':id/mixing-activity-templates/copy')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Sao chép biểu mẫu pha chế' })
  async copyMixingActivityTemplate(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    const parsed = copyMixingActivityTemplateInput.safeParse(body);
    if (!parsed.success)
      throw new BadRequestException(
        'Vui lòng kiểm tra phiên bản, cỡ lô, đơn vị tính và mô tả của bản sao.',
      );
    return this.items.copyMixingActivityTemplate(
      id,
      await this.auth.getSessionUserId(authorization),
      parsed.data,
    );
  }

  @Patch(':id/features')
  async changeFeatures(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ) {
    const input = featureMutation.safeParse(body);
    if (!input.success) throw new BadRequestException('Cấu hình không hợp lệ.');
    return this.items.changeFeatures(
      id,
      await this.auth.getSessionUserId(authorization),
      input.data,
    );
  }

  @Get(':id/mixing-activity-templates')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Lấy danh sách biểu mẫu pha chế của hàng hoá' })
  listMixingActivityTemplates(@Param('id', ParseIntPipe) id: number) {
    return this.items.listMixingActivityTemplates(id);
  }

  @Post(':id/mixing-activity-templates')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Tạo biểu mẫu pha chế cho hàng hoá' })
  async createMixingActivityTemplate(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    const result = mixingActivityTemplateInput.safeParse(body);
    if (!result.success) {
      throw new BadRequestException(
        'Vui lòng kiểm tra thông tin biểu mẫu pha chế.',
      );
    }
    const actorId = await this.auth.getSessionUserId(authorization);
    return this.items.createMixingActivityTemplate(id, actorId, result.data);
  }

  @Get(':id/mixing-activity-templates/:templateId')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Xem chi tiết biểu mẫu pha chế' })
  getMixingActivityTemplate(
    @Param('id', ParseIntPipe) id: number,
    @Param('templateId', ParseIntPipe) templateId: number,
  ) {
    return this.items.getMixingActivityTemplate(id, templateId);
  }

  @Delete(':id/mixing-activity-templates/:templateId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Xóa biểu mẫu pha chế' })
  async deleteMixingActivityTemplate(
    @Param('id', ParseIntPipe) id: number,
    @Param('templateId', ParseIntPipe) templateId: number,
    @Headers('authorization') authorization?: string,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    await this.items.deleteMixingActivityTemplate(id, templateId, actorId);
  }

  @Post(':id/mixing-activity-templates/:templateId/stages')
  @HttpCode(204)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Quản lý giai đoạn của biểu mẫu pha chế' })
  async changeMixingStage(
    @Param('id', ParseIntPipe) id: number,
    @Param('templateId', ParseIntPipe) templateId: number,
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    const operation = mixingStageOperation.safeParse(body);
    if (!operation.success)
      throw new BadRequestException('Thông tin giai đoạn không hợp lệ.');
    const actorId = await this.auth.getSessionUserId(authorization);
    await this.items.changeMixingStage(id, templateId, actorId, operation.data);
  }

  @Post(':id/mixing-activity-templates/:templateId/stages/:stageId/steps')
  @HttpCode(204)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Thêm bước tiến hành vào giai đoạn pha chế' })
  async createMixingStageStep(
    @Param('id', ParseIntPipe) id: number,
    @Param('templateId', ParseIntPipe) templateId: number,
    @Param('stageId', ParseIntPipe) stageId: number,
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    const input = mixingStageStepInput.safeParse(body);
    if (!input.success)
      throw new BadRequestException('Tên hoặc thứ tự bước không hợp lệ.');
    const actorId = await this.auth.getSessionUserId(authorization);
    await this.items.changeMixingStageStep(id, templateId, stageId, actorId, {
      operation: 'create',
      ...input.data,
    });
  }

  @Patch(':id/mixing-activity-templates/:templateId/stages/:stageId/steps')
  @HttpCode(204)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Quản lý bước tiến hành trong giai đoạn pha chế' })
  async changeMixingStageStep(
    @Param('id', ParseIntPipe) id: number,
    @Param('templateId', ParseIntPipe) templateId: number,
    @Param('stageId', ParseIntPipe) stageId: number,
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    const operation = mixingStageStepMutation.safeParse(body);
    if (!operation.success)
      throw new BadRequestException('Thông tin bước không hợp lệ.');
    const actorId = await this.auth.getSessionUserId(authorization);
    await this.items.changeMixingStageStep(
      id,
      templateId,
      stageId,
      actorId,
      operation.data,
    );
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Xem chi tiết hàng hoá' })
  @ApiParam({ name: 'id', schema: { type: 'integer', minimum: 1 } })
  @ApiOkResponse({ type: ItemResponse })
  @ApiBadRequestResponse({ description: 'ID phải là số nguyên.' })
  @ApiNotFoundResponse({ description: 'Không tìm thấy hàng hoá.' })
  get(@Param('id', ParseIntPipe) id: number) {
    return this.items.get(id);
  }

  @Post()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Thêm hàng hoá' })
  @ApiBody({ type: ItemRequest })
  @ApiCreatedResponse({ type: ItemResponse })
  @ApiBadRequestResponse({ description: 'Dữ liệu hàng hoá không hợp lệ.' })
  @ApiConflictResponse({
    description: 'Mã hàng đã tồn tại.',
  })
  async create(
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    const item = itemInputSchema.safeParse(body);
    if (!item.success) throw new BadRequestException('Invalid item');
    return this.items.save(
      await this.auth.getSessionUserId(authorization),
      item.data,
    );
  }

  @Patch(':id')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Cập nhật hàng hoá' })
  @ApiParam({ name: 'id', schema: { type: 'integer', minimum: 1 } })
  @ApiBody({ type: ItemRequest })
  @ApiOkResponse({ type: ItemResponse })
  @ApiBadRequestResponse({
    description: 'ID hoặc dữ liệu hàng hoá không hợp lệ.',
  })
  @ApiNotFoundResponse({ description: 'Không tìm thấy hàng hoá.' })
  @ApiConflictResponse({
    description: 'Mã hàng đã tồn tại.',
  })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    const item = itemInputSchema.safeParse(body);
    if (!item.success) throw new BadRequestException('Invalid item');
    return this.items.save(
      await this.auth.getSessionUserId(authorization),
      item.data,
      id,
    );
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Xoá hàng hoá' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ description: 'Không tìm thấy hàng hoá.' })
  @ApiConflictResponse({ description: 'Hàng hoá đang được sử dụng.' })
  async delete(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization?: string,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    await this.items.delete(actorId, id);
  }
}
