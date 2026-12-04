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
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../access-control/access-control.decorator';
import {
  assignUserRolesPermission,
  rolePermissions,
} from '../access-control/role-permissions';
import { userPermissions } from '../access-control/user-permissions';
import { AuthService } from '../auth/auth.service';
import { RoleScopeSettingsService } from './role-scope-settings.service';
import {
  departmentSchema,
  newRoleSchema,
  newUserSchema,
  roleItemPermissionsSchema,
  roleUserPermissionsSchema,
  scopedRoleAssignmentSchema,
  userProfileSchema,
} from './settings.schema';
import { SettingsService } from './settings.service';

@Controller('settings')
@ApiTags('Cài đặt')
@ApiBearerAuth()
export class SettingsController {
  constructor(
    private readonly auth: AuthService,
    private readonly settings: SettingsService,
    private readonly scopedRoles: RoleScopeSettingsService,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Lấy danh sách phòng ban cho trang Cài đặt',
  })
  async getSettings(@Headers('authorization') authorization?: string) {
    await this.auth.getSessionUser(authorization);
    return this.settings.getSettings();
  }

  @Get('users')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Lấy danh sách người dùng cho trang Cài đặt' })
  async listUsers(@Headers('authorization') authorization?: string) {
    const actorId = await this.auth.getSessionUserId(authorization);
    return this.settings.listUsers(actorId);
  }

  @Get('roles')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Lấy danh sách vai trò cho trang Cài đặt' })
  async listRoles(@Headers('authorization') authorization?: string) {
    const actorId = await this.auth.getSessionUserId(authorization);
    return this.settings.listRoles(actorId);
  }

  @Post('roles')
  @RequirePermissions(rolePermissions.create)
  @ApiOperation({ summary: 'Thêm vai trò' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['name'],
      properties: {
        name: { type: 'string', maxLength: 191 },
        description: { type: 'string', maxLength: 191, nullable: true },
      },
    },
  })
  async createRole(
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    const data = newRoleSchema.safeParse(body);
    if (!data.success) throw new BadRequestException('Invalid role data');
    return this.settings.createRole(actorId, data.data);
  }

  @Put('roles/:id/item-permissions')
  @RequirePermissions(rolePermissions.assignPermissions)
  @HttpCode(204)
  @ApiOperation({ summary: 'Cập nhật quyền hàng hoá của vai trò' })
  async setItemPermissions(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ) {
    const data = roleItemPermissionsSchema.safeParse(body);
    if (!data.success)
      throw new BadRequestException('Invalid Item permissions');
    const actorId = await this.auth.getSessionUserId(authorization);
    await this.scopedRoles.updatePermissions(
      actorId,
      id,
      'items',
      data.data.permissions,
    );
  }

  @Put('roles/:id/item-assignment')
  @RequirePermissions(assignUserRolesPermission)
  @HttpCode(204)
  @ApiOperation({ summary: 'Gán hoặc gỡ vai trò hàng hoá theo tên đăng nhập' })
  async setItemRoleAssignment(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ) {
    const data = scopedRoleAssignmentSchema.safeParse(body);
    if (!data.success)
      throw new BadRequestException('Invalid Item role assignment');
    const actorId = await this.auth.getSessionUserId(authorization);
    await this.scopedRoles.setAssignment(
      actorId,
      id,
      'items',
      data.data.username,
      data.data.assigned,
    );
  }

  @Put('roles/:id/user-permissions')
  @RequirePermissions(userPermissions.managePermissions)
  @HttpCode(204)
  @ApiOperation({ summary: 'Cập nhật quyền người dùng của vai trò' })
  async setUserPermissions(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ) {
    const data = roleUserPermissionsSchema.safeParse(body);
    if (!data.success)
      throw new BadRequestException('Invalid user permissions');
    const actorId = await this.auth.getSessionUserId(authorization);
    await this.scopedRoles.updatePermissions(
      actorId,
      id,
      'users',
      data.data.permissions,
    );
  }

  @Put('roles/:id/user-assignment')
  @RequirePermissions(userPermissions.managePermissions)
  @HttpCode(204)
  @ApiOperation({ summary: 'Gán hoặc gỡ vai trò quản lý người dùng' })
  async setUserRoleAssignment(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ) {
    const data = scopedRoleAssignmentSchema.safeParse(body);
    if (!data.success)
      throw new BadRequestException('Invalid user role assignment');
    const actorId = await this.auth.getSessionUserId(authorization);
    await this.scopedRoles.setAssignment(
      actorId,
      id,
      'users',
      data.data.username,
      data.data.assigned,
    );
  }

  @Post('departments')
  @ApiOperation({ summary: 'Thêm phòng ban' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['name'],
      properties: {
        name: { type: 'string', maxLength: 191 },
        description: { type: 'string', maxLength: 191, nullable: true },
      },
    },
  })
  async createDepartment(
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    const data = departmentSchema.safeParse(body);
    if (!data.success) throw new BadRequestException('Invalid department data');
    return this.settings.createDepartment(actorId, data.data);
  }

  @Post('users')
  @RequirePermissions(userPermissions.create)
  @ApiOperation({ summary: 'Thêm người dùng' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['username', 'password', 'department'],
      properties: {
        username: { type: 'string', minLength: 2, maxLength: 50 },
        password: {
          type: 'string',
          format: 'password',
          minLength: 8,
          maxLength: 50,
          writeOnly: true,
        },
        department: { type: 'string', maxLength: 191 },
        name: { type: 'string', maxLength: 191, nullable: true },
        email: {
          type: 'string',
          format: 'email',
          maxLength: 191,
          nullable: true,
        },
        position: { type: 'string', maxLength: 191, nullable: true },
      },
    },
  })
  async createUser(
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    const data = newUserSchema.safeParse(body);
    if (!data.success) throw new BadRequestException('Invalid user data');
    return this.settings.createUser(actorId, data.data);
  }

  @Put('users/:id')
  @RequirePermissions(userPermissions.update)
  @ApiOperation({ summary: 'Cập nhật thông tin người dùng' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['username', 'department'],
      properties: {
        username: { type: 'string', minLength: 2, maxLength: 50 },
        department: { type: 'string', maxLength: 191 },
        name: { type: 'string', maxLength: 191, nullable: true },
        email: {
          type: 'string',
          format: 'email',
          maxLength: 191,
          nullable: true,
        },
        position: { type: 'string', maxLength: 191, nullable: true },
      },
    },
  })
  async updateUser(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    const data = userProfileSchema.safeParse(body);
    if (!data.success) throw new BadRequestException('Invalid user profile');
    return this.settings.updateUser(actorId, id, data.data);
  }

  @Delete('users/:id')
  @RequirePermissions(userPermissions.delete)
  @HttpCode(204)
  @ApiOperation({ summary: 'Xoá người dùng' })
  async deleteUser(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization?: string,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    await this.settings.deleteUser(actorId, id);
  }
}
