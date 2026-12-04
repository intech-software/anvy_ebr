import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { rolePermissions } from '../src/access-control/role-permissions';
import { loginSchema } from '../src/auth/login.schema';

async function grantRoleManagement() {
  const args = process.argv.slice(2);
  const username = loginSchema.shape.username.safeParse(args[0]);
  if (args.length !== 1 || !username.success) {
    throw new Error('Provide the username of an existing account');
  }

  const prisma = new PrismaClient();
  const permissionNames: string[] = Object.values(rolePermissions);
  const managedRole = 'role-manager';
  try {
    await prisma.$transaction(async (tx) => {
      const user = await tx.users.findUnique({
        where: { username: username.data },
        select: { id: true },
      });
      if (!user) throw new Error('Username not found');

      const role = await tx.roles.upsert({
        where: { name: managedRole },
        create: { name: managedRole, description: 'Quản lý danh mục vai trò' },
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
          'The existing role-manager role has different permissions',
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
