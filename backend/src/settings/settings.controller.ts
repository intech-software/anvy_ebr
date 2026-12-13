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
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { AuthService } from '../auth/auth.service';
import { RoleScopeSettingsService } from './role-scope-settings.service';
import {
  departmentSchema,
  newRoleSchema,
  newUserSchema,
  roleUserPermissionSchema,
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
  @ApiQuery({ name: 'department', required: false, type: String })
  async listUsers(
    @Headers('authorization') authorization?: string,
    @Query('department') department?: string,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    const filter = departmentSchema.shape.name.optional().safeParse(department);
    if (!filter.success) throw new BadRequestException('Invalid department');
    return this.settings.listUsers(actorId, filter.data);
  }

  @Get('roles')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Lấy danh sách vai trò cho trang Cài đặt' })
  async listRoles(@Headers('authorization') authorization?: string) {
    const actorId = await this.auth.getSessionUserId(authorization);
    return this.settings.listRoles(actorId);
  }

  @Post('roles')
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

  @Put('roles/:id')
  @ApiOperation({ summary: 'Sửa vai trò' })
  async updateRole(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    const data = newRoleSchema.safeParse(body);
    if (!data.success) throw new BadRequestException('Invalid role data');
    return this.settings.updateRole(actorId, id, data.data);
  }

  @Delete('roles/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Xoá vai trò' })
  async deleteRole(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization?: string,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    await this.settings.deleteRole(actorId, id);
  }

  @Put('roles/:id/user-permissions')
  @HttpCode(204)
  @ApiOperation({ summary: 'Cập nhật quyền người dùng của vai trò' })
  async setUserPermissions(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    const data = roleUserPermissionsSchema.safeParse(body);
    if (!data.success)
      throw new BadRequestException('Invalid user permissions');
    await this.scopedRoles.updatePermissions(
      actorId,
      id,
      data.data.permissions,
    );
  }

  @Patch('roles/:id/user-permissions')
  @HttpCode(204)
  @ApiOperation({ summary: 'Cấp hoặc gỡ một quyền của vai trò' })
  async setUserPermission(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    const data = roleUserPermissionSchema.safeParse(body);
    if (!data.success) throw new BadRequestException('Invalid user permission');
    await this.scopedRoles.setPermission(
      actorId,
      id,
      data.data.permission,
      data.data.granted,
    );
  }

  @Put('roles/:id/user-assignment')
  @HttpCode(204)
  @ApiOperation({ summary: 'Gán hoặc gỡ vai trò của người dùng' })
  async setUserRoleAssignment(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    const data = scopedRoleAssignmentSchema.safeParse(body);
    if (!data.success)
      throw new BadRequestException('Invalid user role assignment');
    await this.scopedRoles.setAssignment(
      actorId,
      id,
      'userId' in data.data ? data.data.userId : data.data.username,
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
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Thêm người dùng' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['username', 'department'],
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
        roleIds: { type: 'array', items: { type: 'integer', minimum: 1 } },
      },
    },
  })
  async createUser(
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ) {
    await this.auth.getSessionUser(authorization);
    const actorId = await this.auth.getSessionUserId(authorization);
    const data = newUserSchema.safeParse(body);
    if (!data.success) throw new BadRequestException('Invalid user data');
    return this.settings.createUser(actorId, data.data);
  }

  @Put('users/:id')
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
        roleIds: { type: 'array', items: { type: 'integer', minimum: 1 } },
      },
    },
  })
  async updateUser(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ) {
    await this.auth.getSessionUser(authorization);
    const actorId = await this.auth.getSessionUserId(authorization);
    const data = userProfileSchema.safeParse(body);
    if (!data.success) throw new BadRequestException('Invalid user profile');
    return this.settings.updateUser(actorId, id, data.data);
  }

  @Delete('users/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Xoá người dùng' })
  async deleteUser(
    @Param('id', ParseIntPipe) id: number,
    @Headers('authorization') authorization?: string,
  ) {
    await this.auth.getSessionUser(authorization);
    const actorId = await this.auth.getSessionUserId(authorization);
    await this.settings.deleteUser(actorId, id);
  }
}
