import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { itemPermissionNames } from '../access-control/item-permissions';
import { userManagementPermissionNames } from '../access-control/user-permissions';
import { writeAuditLog } from '../audit-logs/write-audit-log';
import { PrismaService } from '../prisma.service';

@Injectable()
export class RoleScopeSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async updatePermissions(
    actorId: number,
    roleId: number,
    scope: 'items' | 'users',
    requested: string[],
  ) {
    const allowed = this.getScope(scope);
    await this.prisma.$transaction(async (tx) => {
      const role = await this.lockRole(tx, roleId);
      const previous = role.permissions.filter((name) =>
        allowed.permissions.includes(name),
      );
      const next = allowed.permissions.filter((name) =>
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
        oldValues: { [allowed.auditKey]: previous },
        newValues: { [allowed.auditKey]: next },
        reason: `Phân quyền ${allowed.label}`,
      });
    });
  }

  async setAssignment(
    actorId: number,
    roleId: number,
    scope: 'items' | 'users',
    username: string,
    assigned: boolean,
  ) {
    const allowed = this.getScope(scope);
    await this.prisma.$transaction(async (tx) => {
      const role = await this.lockRole(tx, roleId);
      if (
        !role.permissions.every((name) => allowed.permissions.includes(name))
      ) {
        throw new ForbiddenException(
          'Role has permissions outside the selected scope',
        );
      }
      const user = await tx.users.findUnique({
        where: { username },
        select: { id: true, name: true, username: true },
      });
      if (!user) throw new NotFoundException('User not found');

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
        reason: `${assigned ? 'Gán' : 'Gỡ'} vai trò ${allowed.label}`,
      });
    });
  }

  private getScope(scope: 'items' | 'users'): {
    permissions: readonly string[];
    label: string;
    auditKey: string;
  } {
    return scope === 'items'
      ? {
          permissions: itemPermissionNames,
          label: 'hàng hoá',
          auditKey: 'item_permissions',
        }
      : {
          permissions: userManagementPermissionNames,
          label: 'người dùng',
          auditKey: 'user_permissions',
        };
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
      permissions: links.map(({ permission }) => permission.name),
    };
  }
}
