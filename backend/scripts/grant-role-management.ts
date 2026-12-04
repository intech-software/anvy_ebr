import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import {
  assignUserRolesPermission,
  rolePermissions,
} from '../src/access-control/role-permissions';
import { userPermissions } from '../src/access-control/user-permissions';
import { loginSchema } from '../src/auth/login.schema';

async function grantRoleManagement() {
  const args = process.argv.slice(2);
  const username = loginSchema.shape.username.safeParse(args[0]);
  const manageItems = args[1] === '--items';
  const manageUsers = args[1] === '--users';
  if (
    !username.success ||
    (args.length !== 1 && !(args.length === 2 && (manageItems || manageUsers)))
  ) {
    throw new Error(
      'Provide the username of an existing account, optionally followed by --items or --users',
    );
  }

  const prisma = new PrismaClient();
  const permissionNames: string[] = [
    rolePermissions.list,
    rolePermissions.create,
  ];
  const managedRole = manageItems
    ? 'item-permission-manager'
    : manageUsers
      ? 'user-permission-manager'
      : 'role-manager';
  if (manageItems) {
    permissionNames.push(
      rolePermissions.assignPermissions,
      assignUserRolesPermission,
    );
  }
  if (manageUsers) permissionNames.push(userPermissions.managePermissions);
  try {
    await prisma.$transaction(async (tx) => {
      const user = await tx.users.findUnique({
        where: { username: username.data },
        select: { id: true },
      });
      if (!user) throw new Error('Username not found');

      const role = await tx.roles.upsert({
        where: { name: managedRole },
        create: {
          name: managedRole,
          description: manageItems
            ? 'Quản lý phân quyền hàng hoá'
            : manageUsers
              ? 'Quản lý phân quyền người dùng'
              : 'Quản lý danh mục vai trò',
        },
        update: {},
        select: {
          id: true,
          rolePermissions: {
            select: { permission: { select: { name: true } } },
          },
          _count: { select: { userRoles: true } },
        },
      });
      const current = role.rolePermissions.map(
        ({ permission }) => permission.name,
      );
      if (
        current.some((name) => !permissionNames.includes(name)) ||
        (role._count.userRoles > 0 && current.length !== permissionNames.length)
      ) {
        throw new Error(
          `The existing ${managedRole} role has different permissions`,
        );
      }

      for (const name of permissionNames) {
        const permission = await tx.permissions.upsert({
          where: { name },
          create: { name },
          update: {},
          select: { id: true },
        });
        const link = { role_id: role.id, permission_id: permission.id };
        await tx.rolePermissions.upsert({
          where: { role_id_permission_id: link },
          create: link,
          update: {},
        });
      }

      const assignment = { user_id: user.id, role_id: role.id };
      await tx.userRoles.upsert({
        where: { user_id_role_id: assignment },
        create: assignment,
        update: {},
      });
    });
    console.log('Granted role management to %s', username.data);
  } finally {
    await prisma.$disconnect();
  }
}

void grantRoleManagement().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : 'Could not grant role management',
  );
  process.exitCode = 1;
});
