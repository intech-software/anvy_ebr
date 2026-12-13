import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  isRetiredUserPermission,
  userManagementPermissionNames,
} from '../access-control/user-permissions';
import { writeAuditLog } from '../audit-logs/write-audit-log';
import { PrismaService } from '../prisma.service';

const allowedPermissions: ReadonlySet<string> = new Set(
  userManagementPermissionNames,
);

@Injectable()
export class RoleScopeSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async updatePermissions(
    actorId: number,
    roleId: number,
    requested: string[],
  ) {
    await this.prisma.$transaction(async (tx) => {
      const role = await this.lockRole(tx, roleId);
      const previous = role.permissions.filter((name) =>
        allowedPermissions.has(name),
      );
      const next: string[] = userManagementPermissionNames.filter((name) =>
        requested.includes(name),
      );
      const removed = previous.filter((name) => !next.includes(name));
      const added = next.filter((name) => !previous.includes(name));
      if (!removed.length && !added.length) return;

      if (removed.length) {
        await tx.rolePermissions.deleteMany({
          where: { role_id: roleId, permission: { name: { in: removed } } },
        });
      }
      for (const name of added) {
        const permission = await tx.permissions.upsert({
          where: { name },
          create: { name },
          update: {},
          select: { id: true },
        });
        await tx.rolePermissions.create({
          data: { role_id: roleId, permission_id: permission.id },
        });
      }
      await writeAuditLog(tx, {
        actorId,
        entityType: 'roles',
        entityId: roleId,
        entityName: role.name,
        action: 'UPDATE',
        oldValues: { user_permissions: previous },
        newValues: { user_permissions: next },
        reason: 'Phân quyền người dùng',
      });
    });
  }

  async setAssignment(
    actorId: number,
    roleId: number,
    userIdOrUsername: number | string,
    assigned: boolean,
  ) {
    await this.prisma.$transaction(async (tx) => {
      const matchUser =
        typeof userIdOrUsername === 'number'
          ? Prisma.sql`id = ${userIdOrUsername}`
          : Prisma.sql`username = ${userIdOrUsername}`;
      const [user] = await tx.$queryRaw<
        { id: number; name: string | null; username: string }[]
      >`SELECT id, name, username FROM users WHERE ${matchUser} FOR UPDATE`;
      if (!user) throw new NotFoundException('User not found');

      const role = await this.lockRole(tx, roleId);
      const assignment = { role_id: roleId, user_id: user.id };
      const result = assigned
        ? await tx.userRoles.createMany({
            data: [assignment],
            skipDuplicates: true,
          })
        : await tx.userRoles.deleteMany({ where: assignment });
      if (!result.count) return;

      const value = { role_id: roleId, role_name: role.name };
      await writeAuditLog(tx, {
        actorId,
        entityType: 'users',
        entityId: user.id,
        entityName: user.name || user.username,
        action: 'UPDATE',
        oldValues: assigned ? undefined : value,
        newValues: assigned ? value : undefined,
        reason: `${assigned ? 'Gán' : 'Gỡ'} vai trò người dùng`,
      });
    });
  }

  private async lockRole(tx: Prisma.TransactionClient, roleId: number) {
    if (!Number.isSafeInteger(roleId) || roleId < 1 || roleId > 2147483647) {
      throw new NotFoundException('Role not found');
    }
    const [role] = await tx.$queryRaw<{ name: string }[]>`
      SELECT name FROM roles WHERE id = ${roleId} FOR UPDATE
    `;
    if (!role) throw new NotFoundException('Role not found');
    const links = await tx.rolePermissions.findMany({
      where: { role_id: roleId },
      select: { permission: { select: { name: true } } },
    });
    return {
      ...role,
      permissions: links
        .map(({ permission }) => permission.name)
        .filter((name) => !isRetiredUserPermission(name)),
    };
  }
}
