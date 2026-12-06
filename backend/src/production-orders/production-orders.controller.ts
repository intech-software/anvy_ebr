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
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { AuthService } from '../auth/auth.service';
import {
  ProductionOrdersService,
  productionOrderPageSize,
} from './production-orders.service';

const idSchema = z.number().int().positive().max(2147483647);
const pageSchema = z.coerce
  .number()
  .int()
  .min(1)
  .max(Math.floor(2147483647 / productionOrderPageSize))
  .default(1);
const optionalDate = z.iso
  .date()
  .refine((date) => date >= '1000-01-01')
  .transform((date) => new Date(`${date}T00:00:00.000Z`))
  .nullable()
  .optional();
const orderSchema = z.object({
  item_id: idSchema,
  order_code: z
    .string()
    .trim()
    .max(191)
    .nullable()
    .transform((value) => value || null)
    .optional(),
  batch_number: z.string().trim().min(1).max(191),
  batch_size: z
    .string()
    .trim()
    .regex(/^\d{1,15}(?:[.,]\d{1,3})?$/)
    .transform((size) => new Prisma.Decimal(size.replace(',', '.')))
    .refine((size) => size.greaterThan(0)),
  unit: z.string().trim().min(1).max(191),
  production_date: optionalDate,
  expiry_date: optionalDate,
});

const materialQuantity = z
  .string()
  .trim()
  .regex(/^\d{1,12}(?:[.,]\d{1,6})?$/)
  .transform((quantity) => new Prisma.Decimal(quantity.replace(',', '.')));
const materialSchema = z.object({
  material_name: z.string().trim().min(1).max(191),
  batch_number: z
    .string()
    .trim()
    .max(191)
    .transform((value) => value || null),
  planned_quantity: materialQuantity,
  actual_issued_quantity: materialQuantity.nullable(),
  unit: z.string().trim().min(1).max(191),
  expiry_date: optionalDate,
  notes: z
    .string()
    .trim()
    .max(4000)
    .transform((value) => value || null),
});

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
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Lấy danh sách lệnh sản xuất' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  async list(
    @Query('page') query: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    await this.auth.getSessionUser(authorization);
    const page = pageSchema.safeParse(query);
    if (!page.success) throw new BadRequestException('Invalid page');

    return this.orders.list(page.data);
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

  @Post(':id/materials')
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

  @Post()
  @ApiOperation({ summary: 'Thêm lệnh sản xuất' })
  async create(
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    return this.orders.save(actorId, parseOrder(body));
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
