import {
  ConflictException,
  Injectable,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { compare, hash } from 'bcrypt';
import { createHash, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { writeAuditLog } from '../audit-logs/write-audit-log';
import { PrismaService } from '../prisma.service';
import { AvatarStorage } from './avatar-storage.service';
import { changePasswordSchema } from './change-password.schema';
import { loginSchema } from './login.schema';
import { tokenLifetime } from './token-settings';

// Run bcrypt for unknown usernames too, so failures take comparable time.
const dummyHash =
  '$2b$12$vvNZBn6wEpR6pwFodRIWoOxOK0UiROOwTUaW9QqVRj6TTkI9zpqK2';

function digest(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

type TokenClaims = { sub?: unknown; sid?: unknown; token_use?: unknown };

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly avatarStorage: AvatarStorage,
    private readonly config: ConfigService,
  ) {}

  async login({ username, password }: z.infer<typeof loginSchema>) {
    const user = await this.prisma.users.findUnique({
      where: { username },
      select: { id: true, password: true },
    });
    const valid = await compare(password, user?.password ?? dummyHash);

    if (!user || !valid) {
      throw new UnauthorizedException();
    }

    const sid = digest(randomUUID());
    const issuedAt = Math.floor(Date.now() / 1000);
    const lifetime = tokenLifetime(
      this.config.get<string>('JWT_REFRESH_EXPIRES_IN'),
      2592000,
    );
    const [accessToken, refreshToken] = await Promise.all([
      this.signAccess(user.id, sid),
      this.jwt.signAsync(
        { sub: user.id, sid, token_use: 'refresh', iat: issuedAt },
        { expiresIn: lifetime },
      ),
    ]);
    await this.prisma.connectionLogins.create({
      data: {
        login_key: sid,
        user_id: user.id,
        refresh_token_hash: digest(refreshToken),
        refresh_expires_at: new Date((issuedAt + lifetime) * 1000),
      },
    });
    return { accessToken, refreshToken };
  }

  async refreshToken(refreshToken: string) {
    const where = await this.refreshSession(refreshToken);
    const login = await this.prisma.connectionLogins.findUnique({
      where,
      select: { user_id: true, login_key: true },
    });
    if (!login) throw new UnauthorizedException();
    return {
      accessToken: await this.signAccess(login.user_id, login.login_key),
    };
  }

  async logout(refreshToken: string) {
    const where = await this.refreshSession(refreshToken);
    await this.prisma.$transaction(async (tx) => {
      const endedAt = new Date();
      const { count } = await tx.connectionLogins.updateMany({
        where,
        data: { refresh_token_hash: null, ended_at: endedAt },
      });
      if (!count) throw new UnauthorizedException();
      await tx.userAppSessions.updateMany({
        where: { login_key: where.login_key, ended_at: null },
        data: { ended_at: endedAt, active_key: null },
      });
    });
  }

  private signAccess(userId: number, sid: string) {
    return this.jwt.signAsync(
      { sub: userId, sid, token_use: 'access' },
      { jwtid: randomUUID() },
    );
  }

  private async refreshSession(token: string) {
    const { userId, sid, tokenUse } = await this.verifyToken(token);
    if (tokenUse !== 'refresh' || !sid) throw new UnauthorizedException();
    return {
      login_key: sid,
      user_id: userId,
      refresh_token_hash: digest(token),
      refresh_expires_at: { gt: new Date() },
      ended_at: null,
    };
  }

  async getSessionUser(authorization?: string) {
    const id = await this.getSessionUserId(authorization);
    const user = await this.prisma.users.findUnique({
      where: { id },
      select: {
        username: true,
        name: true,
        email: true,
        position: true,
        department: true,
        avatar: true,
      },
    });
    if (!user) {
      throw new UnauthorizedException();
    }

    return user;
  }

  async updateAvatar(
    authorization: string | undefined,
    file: Express.Multer.File,
  ): Promise<void> {
    const id = await this.getSessionUserId(authorization);
    const user = await this.prisma.users.findUnique({
      where: { id },
      select: {
        avatar: true,
        avatar_public_id: true,
        name: true,
        username: true,
      },
    });
    if (!user) throw new UnauthorizedException();

    const uploaded = await this.avatarStorage.upload(file);
    const { count } = await this.prisma
      .$transaction(async (tx) => {
        const result = await tx.users.updateMany({
          where: { id, avatar_public_id: user.avatar_public_id },
          data: uploaded,
        });
        if (result.count) {
          await writeAuditLog(tx, {
            actorId: id,
            entityType: 'users',
            entityId: id,
            entityName: user.name || user.username,
            action: 'UPDATE',
            oldValues: { avatar: user.avatar },
            newValues: { avatar: uploaded.avatar },
            reason: 'Đổi ảnh đại diện',
          });
        }
        return result;
      })
      .catch(async (error: unknown) => {
        const current = await this.prisma.users
          .findUnique({ where: { id }, select: { avatar_public_id: true } })
          .catch(() => undefined);
        if (
          current !== undefined &&
          current?.avatar_public_id !== uploaded.avatar_public_id
        ) {
          await this.avatarStorage.remove(uploaded.avatar_public_id);
        }
        if (current?.avatar_public_id === uploaded.avatar_public_id)
          return { count: 1 };
        throw error;
      });
    if (count !== 1) {
      await this.avatarStorage.remove(uploaded.avatar_public_id);
      throw new ConflictException('The avatar was already changed');
    }
    await this.avatarStorage.remove(user.avatar_public_id);
  }

  async changePassword(
    authorization: string | undefined,
    { currentPassword, newPassword }: z.infer<typeof changePasswordSchema>,
  ): Promise<void> {
    const id = await this.getSessionUserId(authorization);
    const user = await this.prisma.users.findUnique({
      where: { id },
      select: { password: true, name: true, username: true },
    });
    if (!user) {
      throw new UnauthorizedException();
    }
    if (!(await compare(currentPassword, user.password))) {
      throw new UnprocessableEntityException('Incorrect current password');
    }

    const password = await hash(newPassword, 12);
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.users.updateMany({
        where: { id, password: user.password },
        data: { password },
      });
      if (count !== 1)
        throw new ConflictException('The password was already changed');
      await writeAuditLog(tx, {
        actorId: id,
        entityType: 'users',
        entityId: id,
        entityName: user.name || user.username,
        action: 'UPDATE',
        reason: 'Đổi mật khẩu',
      });
    });
  }

  async getSessionUserId(authorization?: string): Promise<number> {
    return (await this.getSessionIdentity(authorization)).userId;
  }

  async getSessionIdentity(authorization?: string) {
    const token = authorization?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) throw new UnauthorizedException();

    const { userId, sid, tokenUse } = await this.verifyToken(token);
    // Allow access tokens issued before refresh sessions were introduced.
    if (tokenUse === undefined && sid === undefined)
      return { userId, loginKey: digest(token) };
    if (tokenUse !== 'access' || !sid) throw new UnauthorizedException();
    const login = await this.prisma.connectionLogins.findUnique({
      where: {
        login_key: sid,
        user_id: userId,
        ended_at: null,
        refresh_expires_at: { gt: new Date() },
      },
      select: { login_key: true },
    });
    if (!login) throw new UnauthorizedException();
    return { userId, loginKey: login.login_key };
  }

  private async verifyToken(token: string) {
    const payload = await this.jwt
      .verifyAsync<TokenClaims>(token, {
        issuer: 'anvy-ebr',
        algorithms: ['HS256'],
      })
      .catch(() => {
        throw new UnauthorizedException();
      });
    if (
      typeof payload.sub !== 'number' ||
      !Number.isSafeInteger(payload.sub) ||
      payload.sub < 1
    )
      throw new UnauthorizedException();
    if (
      payload.sid !== undefined &&
      (typeof payload.sid !== 'string' || !/^[a-f0-9]{64}$/.test(payload.sid))
    )
      throw new UnauthorizedException();
    return {
      userId: payload.sub,
      sid: payload.sid,
      tokenUse: payload.token_use,
    };
  }
}
