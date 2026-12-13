import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma.service';
import { materialPermissionNames } from './material-permissions';
import { userPermissions } from './user-permissions';

export const roleAccessSelect = {
  id: true,
  name: true,
  rolePermissions: { select: { permission: { select: { name: true } } } },
} satisfies Prisma.RolesSelect;

export const userAccessSelect = {
  userRoles: {
    select: {
      role: { select: roleAccessSelect },
    },
  },
} satisfies Prisma.UsersSelect;

export function getAssignedAccess(
  user: Prisma.UsersGetPayload<{ select: typeof userAccessSelect }>,
) {
  const roles = user.userRoles.map(({ role }) => role);
  return {
    roles: new Set(roles.map(({ name }) => name)),
    permissions: new Set(
      roles.flatMap(({ rolePermissions }) =>
        rolePermissions.map(({ permission }) => permission.name),
      ),
    ),
  };
}

@Injectable()
export class AccessControlService {
  constructor(private readonly prisma: PrismaService) {}

  async getUserAccess(id: number, db: Prisma.TransactionClient = this.prisma) {
    const user = await db.users.findUnique({
      where: { id },
      select: userAccessSelect,
    });
    return user ? getAssignedAccess(user) : null;
  }

  async requirePermission(
    id: number,
    permission: string,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    const access = await this.getUserAccess(id, db);
    if (!access) throw new UnauthorizedException();
    if (!access.permissions.has(permission)) throw new ForbiddenException();
    return access;
  }

  async requireProtectedRoleAccess(
    actorId: number,
    roleIds: number[],
    tx: Prisma.TransactionClient,
  ) {
    if (!roleIds.length) return;
    const protectedRole = await tx.rolePermissions.findFirst({
      where: {
        role_id: { in: roleIds },
        permission: {
          name: {
            in: [...materialPermissionNames, userPermissions.managePermissions],
          },
        },
      },
      select: { id: true },
    });
    if (protectedRole) {
      await this.requirePermission(
        actorId,
        userPermissions.managePermissions,
        tx,
      );
    }
  }
}
