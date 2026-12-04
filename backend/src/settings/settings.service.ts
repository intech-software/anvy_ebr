import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { hash } from 'bcrypt';
import type { z } from 'zod';
import {
  AccessControlService,
  getAssignedAccess,
  userAccessSelect,
} from '../access-control/access-control.service';
import { isItemPermission } from '../access-control/item-permissions';
import {
  assignUserRolesPermission,
  rolePermissions,
} from '../access-control/role-permissions';
import {
  userManagementPermissionNames,
  userPermissions,
} from '../access-control/user-permissions';
import { writeAuditLog } from '../audit-logs/write-audit-log';
import { PrismaService } from '../prisma.service';
import type {
  departmentSchema,
  newRoleSchema,
  newUserSchema,
  userProfileSchema,
} from './settings.schema';

const userProfileSelect = {
  id: true,
  username: true,
  name: true,
  email: true,
  position: true,
  department: true,
} satisfies Prisma.UsersSelect;

function canManageUser(
  actorPermissions: Set<string>,
  targetPermissions: Set<string>,
) {
  return [...targetPermissions].every((permission) =>
    actorPermissions.has(permission),
  );
}

@Injectable()
export class SettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessControl: AccessControlService,
  ) {}

  async getSettings() {
    const departments = await this.prisma.departments.findMany({
      orderBy: { name: 'asc' },
      select: { name: true, description: true },
    });
    return { departments };
  }

  async listUsers(actorId: number) {
    const access = await this.accessControl.getUserAccess(actorId);
    if (!access) throw new UnauthorizedException();

    const canReadAll = access.permissions.has(userPermissions.list);
    const users = await this.prisma.users.findMany({
      where: canReadAll ? undefined : { id: actorId },
      orderBy: { username: 'asc' },
      select: { ...userProfileSelect, ...userAccessSelect },
    });
    return {
      users: users.map(({ userRoles, ...profile }) => {
        const manage = canManageUser(
          access.permissions,
          getAssignedAccess({ userRoles }).permissions,
        );
        return {
          ...profile,
          canUpdate: manage && access.permissions.has(userPermissions.update),
          canDelete:
            manage &&
            profile.id !== actorId &&
            access.permissions.has(userPermissions.delete),
        };
      }),
      canReadAll,
      canCreate: access.permissions.has(userPermissions.create),
    };
  }

  async listRoles(actorId: number) {
    const access = await this.accessControl.getUserAccess(actorId);
    if (!access) throw new UnauthorizedException();
    if (!access.permissions.has(rolePermissions.list)) {
      throw new ForbiddenException();
    }

    const roles = await this.prisma.roles.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        description: true,
        rolePermissions: { select: { permission: { select: { name: true } } } },
      },
    });
    return {
      roles: roles.map(({ rolePermissions: links, ...role }) => {
        const names = links.map(({ permission }) => permission.name);
        const itemPermissions = names.filter(isItemPermission);
        const userPermissions = userManagementPermissionNames.filter(
          (permission) => names.includes(permission),
        );
        return {
          ...role,
          permissionCount: links.length,
          itemPermissions,
          isItemRole: itemPermissions.length === links.length,
          userPermissions,
          isUserRole: userPermissions.length === links.length,
        };
      }),
      canCreate: access.permissions.has(rolePermissions.create),
      canEditItemPermissions: access.permissions.has(
        rolePermissions.assignPermissions,
      ),
      canAssignItemRoles: access.permissions.has(assignUserRolesPermission),
      canManageUserPermissions: access.permissions.has(
        userPermissions.managePermissions,
      ),
    };
  }

  async createRole(actorId: number, data: z.infer<typeof newRoleSchema>) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const role = await tx.roles.create({
          data,
          select: { id: true, name: true, description: true },
        });
        await writeAuditLog(tx, {
          actorId,
          entityType: 'roles',
          entityId: role.id,
          entityName: role.name,
          action: 'CREATE',
          newValues: role,
        });
        return role;
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Role name already exists');
      }
      throw error;
    }
  }

  async createDepartment(
    actorId: number,
    data: z.infer<typeof departmentSchema>,
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const department = await tx.departments.create({
          data,
          select: { name: true, description: true },
        });
        await writeAuditLog(tx, {
          actorId,
          entityType: 'departments',
          entityId: department.name,
          entityName: department.name,
          action: 'CREATE',
          newValues: department,
        });
        return { name: department.name };
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Department name already exists');
      }
      throw error;
    }
  }

  async createUser(actorId: number, input: z.infer<typeof newUserSchema>) {
    const { department, password, ...profile } = input;
    try {
      const passwordHash = await hash(password, 12);
      return await this.prisma.$transaction(async (tx) => {
        const user = await tx.users.create({
          data: {
            ...profile,
            password: passwordHash,
            departmentObj: { connect: { name: department } },
          },
          select: {
            id: true,
            username: true,
            name: true,
            position: true,
            department: true,
          },
        });
        await writeAuditLog(tx, {
          actorId,
          entityType: 'users',
          entityId: user.id,
          entityName: user.name || user.username,
          action: 'CREATE',
          newValues: user,
        });
        return { username: user.username };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002')
          throw new ConflictException('Username or email already exists');
        if (error.code === 'P2025' || error.code === 'P2003') {
          throw new BadRequestException('Department does not exist');
        }
      }
      throw error;
    }
  }

  async updateUser(
    actorId: number,
    id: number,
    input: z.infer<typeof userProfileSchema>,
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const before = await this.getManageableUser(tx, actorId, id);
        if (
          before.username === input.username &&
          before.name === input.name &&
          before.email === input.email &&
          before.position === input.position &&
          before.department === input.department
        ) {
          return { username: before.username };
        }
        const { department, ...profile } = input;
        const after = await tx.users.update({
          where: { id },
          data: {
            ...profile,
            departmentObj: { connect: { name: department } },
          },
          select: userProfileSelect,
        });
        await writeAuditLog(tx, {
          actorId,
          entityType: 'users',
          entityId: id,
          entityName: after.name || after.username,
          action: 'UPDATE',
          oldValues: before,
          newValues: after,
        });
        return { username: after.username };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002')
          throw new ConflictException('Username or email already exists');
        if (error.code === 'P2025' || error.code === 'P2003') {
          throw new BadRequestException('Department does not exist');
        }
      }
      throw error;
    }
  }

  async deleteUser(actorId: number, id: number) {
    if (actorId === id)
      throw new ForbiddenException('Cannot delete your own account');
    await this.prisma.$transaction(async (tx) => {
      const user = await this.getManageableUser(tx, actorId, id);
      await tx.users.delete({ where: { id } });
      await writeAuditLog(tx, {
        actorId,
        entityType: 'users',
        entityId: id,
        entityName: user.name || user.username,
        action: 'DELETE',
        oldValues: user,
      });
    });
  }

  private async getManageableUser(
    tx: Prisma.TransactionClient,
    actorId: number,
    id: number,
  ) {
    if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) {
      throw new NotFoundException('User not found');
    }
    const [locked] = await tx.$queryRaw<{ id: number }[]>`
      SELECT id FROM users WHERE id = ${id} FOR UPDATE
    `;
    if (!locked) throw new NotFoundException('User not found');

    const actor = await this.accessControl.getUserAccess(actorId, tx);
    if (!actor) throw new UnauthorizedException();
    if (actorId !== id && !actor.permissions.has(userPermissions.list)) {
      throw new ForbiddenException('Cannot manage another user');
    }
    const target = await tx.users.findUnique({
      where: { id },
      select: { ...userProfileSelect, ...userAccessSelect },
    });
    if (!target) throw new NotFoundException('User not found');
    if (
      !canManageUser(actor.permissions, getAssignedAccess(target).permissions)
    ) {
      throw new ForbiddenException(
        'Cannot manage a user with higher permissions',
      );
    }
    const { userRoles: _roles, ...profile } = target;
    return profile;
  }
}
