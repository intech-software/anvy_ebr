import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PATH_METADATA } from '@nestjs/common/constants';
import { PrismaService } from '../prisma.service';
import { clientIp, matchesNetwork } from './network';
import type { Request } from 'express';
import { AuthService } from '../auth/auth.service';
import {
  REQUIRED_PERMISSIONS,
  REQUIRED_ROLES,
} from './access-control.decorator';
import { AccessControlService } from './access-control.service';

@Injectable()
export class AccessControlGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
    private readonly accessControl: AccessControlService,
    private readonly db: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    const requiredRoles = this.reflector.getAllAndMerge<string[]>(
      REQUIRED_ROLES,
      targets,
    );
    const requiredPermissions = this.reflector.getAllAndMerge<string[]>(
      REQUIRED_PERMISSIONS,
      targets,
    );
    const path = this.reflector.get<string>(PATH_METADATA, context.getClass());
    const handler = this.reflector.get<string>(
      PATH_METADATA,
      context.getHandler(),
    );
    const protectedRoute =
      path === 'items' ||
      path?.startsWith('production-orders') ||
      (path === 'audit-logs' && handler?.startsWith('production-orders'));
    const needsAccess = requiredRoles.length || requiredPermissions.length;
    if (!protectedRoute && !needsAccess) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const userId = await this.auth.getSessionUserId(
      request.headers.authorization,
    );
    if (protectedRoute) {
      const user = await this.db.users.findUnique({
        where: { id: userId },
        select: { ipRestricted: true },
      });
      if (!user) throw new UnauthorizedException();
      if (user.ipRestricted) {
        const ranges = await this.db.networkRange.findMany({
          select: { cidr: true },
        });
        if (
          !matchesNetwork(
            clientIp(request),
            ranges.map((r) => r.cidr),
          )
        ) {
          throw new ForbiddenException({
            statusCode: 403,
            code: 'IP_ACCESS_DENIED',
            message:
              'Vui lòng kết nối mạng được phép để truy cập chức năng này.',
          });
        }
      }
    }
    if (!needsAccess) return true;
    const access = await this.accessControl.getUserAccess(userId);
    if (!access) throw new UnauthorizedException();

    return (
      requiredRoles.every((role) => access.roles.has(role)) &&
      requiredPermissions.every((permission) =>
        access.permissions.has(permission),
      )
    );
  }
}
