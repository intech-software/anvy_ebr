import { createHash } from 'node:crypto';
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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiProduces,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { z } from 'zod';
import { RequirePermissions } from '../access-control/access-control.decorator';
import { AccessControlService } from '../access-control/access-control.service';
import { materialPermissions } from '../access-control/material-permissions';
import { AuthService } from '../auth/auth.service';
import { maxImportPreviewTokenBytes } from '../import-preview-token';
import { ProductionOrderImportToken } from './production-order-import-token';
import {
  idSchema,
  materialSchema,
  materialUpdateSchema,
  orderSchema,
} from './production-order-input.schema';
import {
  maxProductionOrderWorkbookBytes,
  readProductionOrderWorkbook,
} from './production-order-workbook';
import {
  ProductionOrdersService,
  productionOrderPageSize,
} from './production-orders.service';
import { WeighingReportService } from './weighing-report.service';
import {
  createWeighingWorkbook,
  maxWeighingWorkbookBytes,
  readWeighingWorkbook,
  weighingWorkbookFilename,
  weighingWorkbookMime,
} from './weighing-workbook';

const pageSchema = z.coerce
  .number()
  .int()
  .min(1)
  .max(Math.floor(2147483647 / productionOrderPageSize))
  .default(1);
function parseOrderId(value: string) {
  const id = idSchema.safeParse(Number(value));
  if (!id.success) throw new BadRequestException('Invalid production order ID');
  return id.data;
}

function parseOrder(body: unknown) {
  const order = orderSchema.safeParse(body);
  if (!order.success) throw new BadRequestException('Invalid production order');
  return order.data;
}

@Controller('production-orders')
@ApiTags('Lệnh sản xuất')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Phiên đăng nhập không hợp lệ.' })
export class ProductionOrdersController {
  constructor(
    private readonly auth: AuthService,
    private readonly orders: ProductionOrdersService,
    private readonly importToken: ProductionOrderImportToken,
    private readonly weighingReport: WeighingReportService,
    private readonly accessControl: AccessControlService,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Lấy danh sách lệnh sản xuất' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'q', required: false, type: String })
  async list(
    @Query('page') query: unknown,
    @Query('q') keyword: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    await this.auth.getSessionUser(authorization);
    const page = pageSchema.safeParse(query);
    if (!page.success) throw new BadRequestException('Invalid page');
    const q = z.string().trim().max(191).default('').safeParse(keyword);
    if (!q.success)
      throw new BadRequestException('Từ khóa tìm kiếm không hợp lệ.');

    return this.orders.list(page.data, q.data);
  }

  @Get('material-permissions')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Xem quyền thao tác nguyên liệu phiếu cân của tài khoản',
  })
  async getMaterialPermissions(
    @Headers('authorization') authorization?: string,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    const access = await this.accessControl.getUserAccess(actorId);
    return {
      canCreate: access?.permissions.has(materialPermissions.create) ?? false,
      canUpdate: access?.permissions.has(materialPermissions.update) ?? false,
      canDelete: access?.permissions.has(materialPermissions.delete) ?? false,
    };
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Xem chi tiết lệnh sản xuất' })
  async get(
    @Param('id') id: string,
    @Headers('authorization') authorization?: string,
  ) {
    await this.auth.getSessionUser(authorization);
    return this.orders.get(parseOrderId(id));
  }

  @Get(':id/weighing-report.pdf')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  @ApiOperation({
    summary:
      'Xuất thông tin lô và ảnh theo các tính năng được bật của lệnh sản xuất dưới dạng PDF',
  })
  @ApiProduces('application/pdf')
  async exportWeighingReport(
    @Param('id') id: string,
    @Headers('authorization') authorization?: string,
  ) {
    await this.auth.getSessionUser(authorization);
    const { stream, size, filename } = await this.weighingReport.export(
      parseOrderId(id),
    );
    return new StreamableFile(stream, {
      type: 'application/pdf',
      disposition: `attachment; filename="${filename}"`,
      length: size,
    });
  }

  @Get(':id/materials')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Xem nguyên liệu trong phiếu cân' })
  async listMaterials(
    @Param('id') id: string,
    @Headers('authorization') authorization?: string,
  ) {
    await this.auth.getSessionUser(authorization);
    return this.orders.listMaterials(parseOrderId(id));
  }

  @Get(':id/materials/template')
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'Tải biểu mẫu Excel phiếu cân' })
  @ApiProduces(weighingWorkbookMime)
  async downloadMaterialsTemplate(
    @Param('id') id: string,
    @Headers('authorization') authorization?: string,
  ) {
    await this.auth.getSessionUser(authorization);
    await this.orders.get(parseOrderId(id));
    const buffer = await createWeighingWorkbook();
    return new StreamableFile(Buffer.from(buffer), {
      type: weighingWorkbookMime,
      disposition: `attachment; filename="${weighingWorkbookFilename}"`,
    });
  }

  @Post(':id/materials/import')
  @RequirePermissions(materialPermissions.create)
  @ApiOperation({ summary: 'Thêm nguyên liệu vào phiếu cân từ Excel' })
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
      limits: {
        fileSize: maxWeighingWorkbookBytes + 1,
        files: 1,
        fields: 0,
      },
    }),
  )
  async importMaterials(
    @Param('id') id: string,
    @Headers('authorization') authorization: string | undefined,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    const orderId = parseOrderId(id);
    if (
      !file?.size ||
      file.size > maxWeighingWorkbookBytes ||
      !/\.xlsx$/i.test(file.originalname)
    ) {
      throw new BadRequestException(
        'Vui lòng chọn một tệp Excel .xlsx tối đa 2 MB.',
      );
    }
    const materials = await readWeighingWorkbook(file.buffer);
    const fingerprint = createHash('sha256').update(file.buffer).digest('hex');
    return this.orders.importMaterials(
      actorId,
      orderId,
      materials,
      fingerprint,
    );
  }

  @Post(':id/materials')
  @RequirePermissions(materialPermissions.create)
  @ApiOperation({ summary: 'Thêm nguyên liệu vào phiếu cân' })
  async createMaterial(
    @Param('id') id: string,
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    const material = materialSchema.safeParse(body);
    if (!material.success)
      throw new BadRequestException('Invalid production order material');
    return this.orders.createMaterial(actorId, parseOrderId(id), material.data);
  }

  @Patch(':id/materials/:materialId')
  @RequirePermissions(materialPermissions.update)
  @HttpCode(204)
  @ApiOperation({ summary: 'Sửa nguyên liệu trong phiếu cân' })
  async updateMaterial(
    @Param('id') id: string,
    @Param('materialId') materialId: string,
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    const material = materialUpdateSchema.safeParse(body);
    if (!material.success)
      throw new BadRequestException('Vui lòng kiểm tra thông tin nguyên liệu.');
    await this.orders.updateMaterial(
      actorId,
      parseOrderId(id),
      parseOrderId(materialId),
      material.data,
    );
  }

  @Delete(':id/materials/:materialId')
  @RequirePermissions(materialPermissions.delete)
  @HttpCode(204)
  @ApiOperation({ summary: 'Xóa nguyên liệu khỏi phiếu cân' })
  async deleteMaterial(
    @Param('id') id: string,
    @Param('materialId') materialId: string,
    @Headers('authorization') authorization?: string,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    await this.orders.deleteMaterial(
      actorId,
      parseOrderId(id),
      parseOrderId(materialId),
    );
  }

  @Post()
  @ApiOperation({ summary: 'Thêm lệnh sản xuất' })
  async create(
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    return this.orders.save(actorId, parseOrder(body));
  }

  @Post('import/preview')
  @RequirePermissions(materialPermissions.create)
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Xem trước lệnh sản xuất và phiếu cân từ Excel' })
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
      limits: {
        fileSize: maxProductionOrderWorkbookBytes + 1,
        files: 1,
        fields: 0,
      },
    }),
  )
  async previewImport(
    @Headers('authorization') authorization: string | undefined,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    if (
      !file?.size ||
      file.size > maxProductionOrderWorkbookBytes ||
      !/\.xlsx$/i.test(file.originalname)
    ) {
      throw new BadRequestException(
        'Vui lòng chọn một tệp Excel .xlsx tối đa 5 MB.',
      );
    }
    const workbook = await readProductionOrderWorkbook(file.buffer);
    const preview = await this.orders.previewWorkbook(workbook);
    return {
      ...preview,
      token: preview.blockedReason
        ? null
        : this.importToken.issue(
            actorId,
            workbook,
            JSON.stringify(preview.order),
          ),
    };
  }

  @Post('import')
  @RequirePermissions(materialPermissions.create)
  @ApiOperation({
    summary: 'Xác nhận nhập lệnh sản xuất và phiếu cân đã xem trước',
  })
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
      limits: {
        files: 0,
        fields: 1,
        fieldSize: maxImportPreviewTokenBytes,
      },
    }),
  )
  async confirmImport(
    @Headers('authorization') authorization: string | undefined,
    @Body('token') token: unknown,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    const { workbook, expectedOrder } = this.importToken.verify(actorId, token);
    return this.orders.importWorkbook(actorId, workbook, expectedOrder);
  }

  @Patch(':id/complete')
  @HttpCode(204)
  @ApiOperation({ summary: 'Kết thúc sản xuất và khóa ghi dữ liệu của lô' })
  async complete(
    @Param('id') id: string,
    @Headers('authorization') authorization?: string,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    await this.orders.complete(actorId, parseOrderId(id));
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Sửa lệnh sản xuất' })
  async update(
    @Param('id') id: string,
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    await this.auth.getSessionUser(authorization);
    const actorId = await this.auth.getSessionUserId(authorization);
    return this.orders.save(actorId, parseOrder(body), parseOrderId(id));
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Xoá lệnh sản xuất' })
  async delete(
    @Param('id') id: string,
    @Headers('authorization') authorization?: string,
  ) {
    await this.auth.getSessionUser(authorization);
    const actorId = await this.auth.getSessionUserId(authorization);
    await this.orders.delete(actorId, parseOrderId(id));
  }
}
