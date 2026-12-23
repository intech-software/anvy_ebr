import { randomUUID } from 'node:crypto';
import type { Request } from 'express';
import { AccessControlService } from '../access-control/access-control.service';
import { AuthService } from '../auth/auth.service';
import { PrismaService } from '../prisma.service';
import { ConnectionHistoryController } from './connection-history.controller';
import { ConnectionHistoryService } from './connection-history.service';

describe('connection history IP', () => {
  const original = process.env.TRUSTED_PROXY_CIDRS;
  afterEach(() => {
    if (original === undefined) delete process.env.TRUSTED_PROXY_CIDRS;
    else process.env.TRUSTED_PROXY_CIDRS = original;
  });

  it('records the last verified client on connect, heartbeat and reconnect', async () => {
    process.env.TRUSTED_PROXY_CIDRS = '10.0.0.5';
    const create = jest.fn();
    const updateMany = jest.fn(() => ({ count: 1 }));
    const connection = randomUUID();
    const tab = randomUUID();
    const tx = {
      connectionLogins: {
        createMany: jest.fn(),
        update: () => ({ ended_at: null }),
      },
      userAppSessions: {
        create,
        updateMany,
        findUnique: () =>
          create.mock.calls.length
            ? {
                id: 1,
                connection_key: connection,
                last_seen_at: new Date(),
                disconnected_at: null,
              }
            : null,
      },
    };
    const prisma = {
      $transaction: (run: (db: typeof tx) => unknown) => run(tx),
    };
    const auth = {
      getSessionIdentity: () => ({ userId: 1, loginKey: 'login' }),
    };
    const controller = new ConnectionHistoryController(
      auth as unknown as AuthService,
      new ConnectionHistoryService(
        prisma as unknown as PrismaService,
        {} as AccessControlService,
      ),
    );
    const send = (event: string, chain: string, peer = '::ffff:127.0.0.1') =>
      controller.presence(undefined, { event, tab, connection }, {
        ip: '::ffff:127.0.0.1',
        socket: { remoteAddress: peer },
        headers: { 'x-forwarded-for': chain },
        get: () => undefined,
      } as unknown as Request);
    const saved = (ip_address?: string): unknown =>
      expect.objectContaining({
        data: expect.objectContaining({ ip_address }),
      });
    await send('connect', '192.0.2.9, ::ffff:192.0.2.10');
    expect(create).toHaveBeenCalledWith(saved('192.0.2.10'));
    await send('beat', '2001:db8::1, 10.0.0.5');
    expect(updateMany).toHaveBeenLastCalledWith(saved('2001:db8::1'));
    await send('connect', '192.0.2.9', '192.0.2.11');
    expect(updateMany).toHaveBeenLastCalledWith(saved('192.0.2.11'));
    await send('beat', 'unknown');
    expect(updateMany).toHaveBeenLastCalledWith(saved(undefined));
  });
});
