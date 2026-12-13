import { randomBytes } from 'node:crypto';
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
  roleAccessSelect,
  userAccessSelect,
} from '../access-control/access-control.service';
import { itemPermissionNames } from '../access-control/item-permissions';
import { materialPermissionNames } from '../access-control/material-permissions';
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

const roleDetailsSelect = {
  id: true,
  name: true,
  description: true,
} satisfies Prisma.RolesSelect;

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

  async listUsers(actorId: number, department?: string) {
    const access = await this.accessControl.getUserAccess(actorId);
    if (!access) throw new UnauthorizedException();

    const canReadAll = access.permissions.has(userPermissions.list);
    const [users, roles] = await Promise.all([
      this.prisma.users.findMany({
        where: { id: canReadAll ? undefined : actorId, department },
        orderBy: { username: 'asc' },
        select: { ...userProfileSelect, avatar: true, ...userAccessSelect },
      }),
      this.prisma.roles.findMany({
        orderBy: { name: 'asc' },
        select: roleDetailsSelect,
      }),
    ]);
    return {
      users: users.map(({ userRoles, ...profile }) => {
        const manage = canManageUser(
          access.permissions,
          getAssignedAccess({ userRoles }).permissions,
        );
        return {
          ...profile,
          roles: userRoles.map(({ role: { id, name } }) => ({ id, name })),
          canUpdate: manage && access.permissions.has(userPermissions.update),
          canDelete:
            manage &&
            profile.id !== actorId &&
            access.permissions.has(userPermissions.delete),
        };
      }),
      canReadAll,
      assignableRoles: roles,
      canCreate: access.permissions.has(userPermissions.create),
    };
  }

  async listRoles(actorId: number) {
    const access = await this.accessControl.getUserAccess(actorId);
    const canManagePermissions =
      access?.permissions.has(userPermissions.managePermissions) ?? false;
    const [roles, permissions] = await this.prisma.$transaction([
      this.prisma.roles.findMany({
        orderBy: { name: 'asc' },
        select: {
          ...roleDetailsSelect,
          rolePermissions: roleAccessSelect.rolePermissions,
        },
      }),
      this.prisma.permissions.findMany({
        orderBy: { id: 'asc' },
        select: { name: true, description: true },
      }),
    ]);
    return {
      permissions: permissions.map((permission) => ({
        ...permission,
        editable:
          userManagementPermissionNames.some(
            (name) => name === permission.name,
          ) ||
          (canManagePermissions &&
            [...materialPermissionNames, ...itemPermissionNames].some(
              (name) => name === permission.name,
            )),
      })),
      roles: roles.map(({ rolePermissions: links, ...role }) => {
        const names = links.map(({ permission }) => permission.name);
        const userPermissions = userManagementPermissionNames.filter(
          (permission) => names.includes(permission),
        );
        return {
          ...role,
          permissionCount: names.length,
          permissionNames: names,
          userPermissions,
        };
      }),
      canCreate: true,
      canUpdate: true,
      canDelete: true,
      canManageUserPermissions: true,
    };
  }

  async createRole(actorId: number, data: z.infer<typeof newRoleSchema>) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const role = await tx.roles.create({
          data,
          select: roleDetailsSelect,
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

  async updateRole(
    actorId: number,
    id: number,
    data: z.infer<typeof newRoleSchema>,
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const before = await this.lockCatalogRole(tx, id);
        if (
          before.name === data.name &&
          before.description === data.description
        )
          return before;

        const role = await tx.roles.update({
          where: { id },
          data,
          select: roleDetailsSelect,
        });
        await writeAuditLog(tx, {
          actorId,
          entityType: 'roles',
          entityId: id,
          entityName: role.name,
          action: 'UPDATE',
          oldValues: before,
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

  async deleteRole(actorId: number, id: number) {
    await this.prisma.$transaction(async (tx) => {
      const role = await this.lockCatalogRole(tx, id);
      await this.accessControl.requireProtectedRoleAccess(actorId, [id], tx);
      await tx.roles.delete({ where: { id } });
      await writeAuditLog(tx, {
        actorId,
        entityType: 'roles',
        entityId: id,
        entityName: role.name,
        action: 'DELETE',
        oldValues: role,
      });
    });
  }

  private async lockCatalogRole(tx: Prisma.TransactionClient, id: number) {
    if (id < 1 || id > 2147483647)
      throw new NotFoundException('Role not found');
    const [role] = await tx.$queryRaw<
      Prisma.RolesGetPayload<{ select: typeof roleDetailsSelect }>[]
    >`
      SELECT id, name, description FROM roles WHERE id = ${id} FOR UPDATE
    `;
    if (!role) throw new NotFoundException('Role not found');
    return role;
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
    await this.accessControl.requirePermission(actorId, userPermissions.create);
    const { department, password, roleIds, ...profile } = input;
    const loginPassword =
      password ?? `Aa1!${randomBytes(18).toString('base64url')}`;
    try {
      const passwordHash = await hash(loginPassword, 12);
      return await this.prisma.$transaction(
        async (tx) => {
          const roles = await this.getRoleChanges(tx, actorId, roleIds);
          const user = await tx.users.create({
            data: {
              ...profile,
              password: passwordHash,
              departmentObj: { connect: { name: department } },
              userRoles: roles?.added.length
                ? {
                    createMany: {
                      data: roles.added.map((role_id) => ({ role_id })),
                    },
                  }
                : undefined,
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
            newValues: roles?.added.length
              ? { ...user, role_ids: roles.added }
              : user,
          });
          return {
            username: user.username,
            initialPassword: password === undefined ? loginPassword : undefined,
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
      );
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
      return await this.prisma.$transaction(
        async (tx) => {
          const { profile: before, userRoles } = await this.getManageableUser(
            tx,
            actorId,
            id,
            userPermissions.update,
          );
          const { department, roleIds, ...profile } = input;
          const currentRoles = userRoles.map(({ role }) => role.id);
          const roles = await this.getRoleChanges(
            tx,
            actorId,
            roleIds,
            currentRoles,
          );
          const rolesChanged = !!(roles?.added.length || roles?.removed.length);
          if (
            !rolesChanged &&
            before.username === input.username &&
            before.name === input.name &&
            before.email === input.email &&
            before.position === input.position &&
            before.department === input.department
          ) {
            return { username: before.username };
          }
          const after = await tx.users.update({
            where: { id },
            data: {
              ...profile,
              departmentObj: { connect: { name: department } },
              userRoles:
                rolesChanged && roles
                  ? {
                      deleteMany: { role_id: { in: roles.removed } },
                      createMany: roles.added.length
                        ? { data: roles.added.map((role_id) => ({ role_id })) }
                        : undefined,
                    }
                  : undefined,
            },
            select: userProfileSelect,
          });
          await writeAuditLog(tx, {
            actorId,
            entityType: 'users',
            entityId: id,
            entityName: after.name || after.username,
            action: 'UPDATE',
            oldValues: rolesChanged
              ? { ...before, role_ids: currentRoles }
              : before,
            newValues:
              rolesChanged && roles
                ? { ...after, role_ids: roles.next }
                : after,
          });
          return { username: after.username };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
      );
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
      const { profile: user, userRoles } = await this.getManageableUser(
        tx,
        actorId,
        id,
        userPermissions.delete,
      );
      await tx.users.delete({ where: { id } });
      await writeAuditLog(tx, {
        actorId,
        entityType: 'users',
        entityId: id,
        entityName: user.name || user.username,
        action: 'DELETE',
        oldValues: { ...user, role_ids: userRoles.map(({ role }) => role.id) },
      });
    });
  }

  private async getRoleChanges(
    tx: Prisma.TransactionClient,
    actorId: number,
    requested: number[] | undefined,
    current: number[] = [],
  ) {
    if (requested === undefined) return;

    const ids = [...new Set([...current, ...requested])].sort((a, b) => a - b);
    if (!ids.length) return;
    const roles = await tx.$queryRaw<{ id: number }[]>`
      SELECT id FROM roles WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE
    `;
    const existing = new Set(roles.map(({ id }) => id));
    const selected = new Set(requested);
    if (requested.some((id) => !existing.has(id))) {
      throw new BadRequestException('Role does not exist');
    }
    const added = [...selected].filter((id) => !current.includes(id));
    const removed = current.filter((id) => !selected.has(id));
    await this.accessControl.requireProtectedRoleAccess(
      actorId,
      [...added, ...removed],
      tx,
    );
    return {
      added,
      removed,
      next: [...selected],
    };
  }

  private async getManageableUser(
    tx: Prisma.TransactionClient,
    actorId: number,
    id: number,
    permission: string,
  ) {
    if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) {
      throw new NotFoundException('User not found');
    }
    const [locked] = await tx.$queryRaw<{ id: number }[]>`
      SELECT id FROM users WHERE id = ${id} FOR UPDATE
    `;
    if (!locked) throw new NotFoundException('User not found');

    const actor = await this.accessControl.requirePermission(
      actorId,
      permission,
      tx,
    );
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
    const { userRoles, ...profile } = target;
    return {
      profile,
      userRoles,
    };
  }
}
