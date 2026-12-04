import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { hash } from 'bcrypt';
import type { z } from 'zod';
import { AccessControlService } from '../access-control/access-control.service';
import { rolePermissions } from '../access-control/role-permissions';
import { writeAuditLog } from '../audit-logs/write-audit-log';
import { PrismaService } from '../prisma.service';
import type {
  departmentSchema,
  newRoleSchema,
  newUserSchema,
} from './settings.schema';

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

    const canReadAll = access.permissions.has('users.list');
    const users = await this.prisma.users.findMany({
      where: canReadAll ? undefined : { id: actorId },
      orderBy: { username: 'asc' },
      select: {
        username: true,
        name: true,
        email: true,
        position: true,
        department: true,
      },
    });
    return { users, canReadAll };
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
        _count: { select: { rolePermissions: true } },
      },
    });
    return {
      roles: roles.map(({ _count, ...role }) => ({
        ...role,
        permissionCount: _count.rolePermissions,
      })),
      canCreate: access.permissions.has(rolePermissions.create),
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
}
