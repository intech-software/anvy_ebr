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
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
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
import { RequirePermissions } from '../access-control/access-control.decorator';
import { itemPermissions } from '../access-control/item-permissions';
import { AuthService } from '../auth/auth.service';
import {
  ItemListResponse,
  ItemRequest,
  ItemResponse,
} from '../swagger/api-models';
import { ItemSessionGuard } from './item-session.guard';
import { ItemsService, itemPageSize } from './items.service';

const filtersSchema = z.object({
  q: z.string().trim().max(191).default(''),
  unit: z.string().trim().max(191).default(''),
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(Math.floor(2147483647 / itemPageSize))
    .default(1),
});

const itemSchema = z.object({
  item_code: z.string().trim().min(1).max(191),
  item_name: z.string().trim().min(1).max(1000),
  unit: z
    .string()
    .trim()
    .max(191)
    .nullable()
    .optional()
    .transform((unit) => unit || null),
});

@Controller('items')
@UseGuards(ItemSessionGuard)
@ApiTags('Danh mục hàng hoá')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Phiên đăng nhập không hợp lệ.' })
export class ItemsController {
  constructor(
    private readonly items: ItemsService,
    private readonly auth: AuthService,
  ) {}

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
  async list(
    @Query() query: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    const filters = filtersSchema.safeParse(query);
    if (!filters.success) throw new BadRequestException('Invalid item filters');
    const actorId = await this.auth.getSessionUserId(authorization);
    const [result, actions] = await Promise.all([
      this.items.list(filters.data),
      this.items.getActions(actorId),
    ]);
    return { ...result, actions };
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
  @RequirePermissions(itemPermissions.create)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Thêm hàng hoá' })
  @ApiBody({ type: ItemRequest })
  @ApiCreatedResponse({ type: ItemResponse })
  @ApiBadRequestResponse({ description: 'Dữ liệu hàng hoá không hợp lệ.' })
  @ApiConflictResponse({ description: 'Mã hàng đã tồn tại.' })
  @ApiForbiddenResponse({ description: 'Cần quyền items.create.' })
  async create(
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    const item = itemSchema.safeParse(body);
    if (!item.success) throw new BadRequestException('Invalid item');
    return this.items.save(
      await this.auth.getSessionUserId(authorization),
      item.data,
    );
  }

  @Patch(':id')
  @RequirePermissions(itemPermissions.update)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Cập nhật hàng hoá' })
  @ApiParam({ name: 'id', schema: { type: 'integer', minimum: 1 } })
  @ApiBody({ type: ItemRequest })
  @ApiOkResponse({ type: ItemResponse })
  @ApiBadRequestResponse({
    description: 'ID hoặc dữ liệu hàng hoá không hợp lệ.',
  })
  @ApiNotFoundResponse({ description: 'Không tìm thấy hàng hoá.' })
  @ApiConflictResponse({ description: 'Mã hàng đã tồn tại.' })
  @ApiForbiddenResponse({ description: 'Cần quyền items.update.' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    const item = itemSchema.safeParse(body);
    if (!item.success) throw new BadRequestException('Invalid item');
    return this.items.save(
      await this.auth.getSessionUserId(authorization),
      item.data,
      id,
    );
  }

  @Delete(':id')
  @RequirePermissions(itemPermissions.delete)
  @HttpCode(204)
  @ApiOperation({ summary: 'Xoá hàng hoá' })
  @ApiNoContentResponse()
  @ApiForbiddenResponse({ description: 'Cần quyền items.delete.' })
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
