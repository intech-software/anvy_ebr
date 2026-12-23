import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Header,
  Headers,
  NotFoundException,
  Put,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { RequirePermissions } from '../access-control/access-control.decorator';
import { userPermissions } from '../access-control/user-permissions';
import { clientIp, normalizeNetwork } from '../access-control/network';
import { PrismaService } from '../prisma.service';
import { AuthService } from '../auth/auth.service';
import { writeAuditLog } from '../audit-logs/write-audit-log';

const id = z.int32().positive();
const input = z.discriminatedUnion('action', [
  z.strictObject({
    action: z.literal('save'),
    id: id.optional(),
    name: z.string().trim().min(1).max(191),
    cidr: z.string().trim().max(64),
  }),
  z.strictObject({ action: z.literal('delete'), id }),
  z.strictObject({ action: z.literal('policy'), id, restricted: z.boolean() }),
]);

@Controller('settings/network')
@RequirePermissions(userPermissions.managePermissions)
export class NetworkController {
  constructor(
    private readonly db: PrismaService,
    private readonly auth: AuthService,
  ) {}
  @Get()
  @Header('Cache-Control', 'private, no-store')
  async list(@Req() req: Request) {
    const [ranges, users] = await Promise.all([
      this.db.networkRange.findMany({ orderBy: { id: 'desc' } }),
      this.db.users.findMany({
        select: { id: true, username: true, name: true, ipRestricted: true },
        orderBy: { username: 'asc' },
      }),
    ]);
    return { ip: clientIp(req) ?? null, ranges, users };
  }

  @Put()
  async change(
    @Body() body: unknown,
    @Headers('authorization') authorization: string,
  ) {
    const actorId = await this.auth.getSessionUserId(authorization);
    const result = input.safeParse(body);
    if (!result.success)
      throw new BadRequestException('Vui lòng kiểm tra tên và địa chỉ IP.');
    const data = result.data;
    try {
      return await this.db.$transaction(async (tx) => {
        if (data.action === 'policy') {
          const user = await tx.users.update({
            where: { id: data.id, ipRestricted: !data.restricted },
            data: { ipRestricted: data.restricted },
            select: { username: true },
          });
          await writeAuditLog(tx, {
            actorId,
            entityId: data.id,
            entityType: 'users',
            entityName: user.username,
            action: 'UPDATE',
            oldValues: { ip_restricted: !data.restricted },
            newValues: { ip_restricted: data.restricted },
          });
          return { ok: true };
        }
        const previous = data.id
          ? await tx.networkRange.findUniqueOrThrow({ where: { id: data.id } })
          : undefined;
        const values =
          data.action === 'save'
            ? { name: data.name, cidr: normalizeNetwork(data.cidr) }
            : undefined;
        const range = values
          ? previous
            ? await tx.networkRange.update({ where: previous, data: values })
            : await tx.networkRange.create({ data: values })
          : await tx.networkRange.delete({
              where: { id: data.id, ...previous },
            });
        await writeAuditLog(tx, {
          actorId,
          entityType: 'network_ranges',
          entityId: range.id,
          entityName: range.name,
          action: values ? (previous ? 'UPDATE' : 'CREATE') : 'DELETE',
          oldValues: previous,
          newValues: values,
        });
        return { ok: true };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002')
          throw new ConflictException('Địa chỉ hoặc dải IP này đã tồn tại.');
        if (error.code === 'P2025')
          throw new NotFoundException(
            'Dữ liệu đã thay đổi. Vui lòng tải lại trang.',
          );
      }
      throw error;
    }
  }
}
