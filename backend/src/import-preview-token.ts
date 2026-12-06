import { createHmac } from 'node:crypto';
import { ConflictException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { z } from 'zod';

export const maxImportPreviewTokenBytes = 16 * 1024 * 1024;

export class ImportPreviewToken {
  private readonly jwt: JwtService;

  constructor(config: ConfigService, scope: string) {
    const secret = createHmac('sha256', config.getOrThrow<string>('JWT_SECRET'))
      .update(`anvy-ebr:${scope}-import-preview`)
      .digest('hex');
    this.jwt = new JwtService({
      secret,
      signOptions: { expiresIn: '15m' },
      verifyOptions: { algorithms: ['HS256'] },
    });
  }

  issue(actorId: number, payload: object) {
    const token = this.jwt.sign({ ...payload, actorId });
    if (Buffer.byteLength(token) > maxImportPreviewTokenBytes) {
      throw new ConflictException(
        'Dữ liệu xem trước quá lớn. Hãy rút ngắn nội dung trong tệp rồi tải lại.',
      );
    }
    return token;
  }

  verify<T>(actorId: number, token: unknown, schema: z.ZodType<T>) {
    const invalid = () =>
      new ConflictException(
        'Bản xem trước đã hết hạn hoặc không hợp lệ. Hãy tải lại tệp.',
      );
    if (
      typeof token !== 'string' ||
      Buffer.byteLength(token) > maxImportPreviewTokenBytes
    )
      throw invalid();
    let payload: unknown;
    try {
      payload = this.jwt.verify(token);
    } catch {
      throw invalid();
    }
    const owner = z.object({ actorId: z.number() }).safeParse(payload);
    const result = schema.safeParse(payload);
    if (!owner.success || owner.data.actorId !== actorId || !result.success)
      throw invalid();
    return result.data;
  }
}
