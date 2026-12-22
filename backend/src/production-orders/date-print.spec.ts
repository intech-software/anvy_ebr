import { BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AppearanceChecksService } from './appearance-checks.service';
import { ProductionPhotoStorageService } from './production-photo-storage.service';

describe('date print checks', () => {
  const input = { kind: 'DATE_PRINT', status: 'PASS' } as const;
  const photos = [{}, {}] as Express.Multer.File[];

  function setup(completed = false) {
    const order = { completed_at: completed ? new Date() : null };
    const addPhoto = jest.fn();
    const create = jest.fn(() => ({ id: 42 }));
    const db = {
      productionOrders: { findUnique: () => order },
      $queryRaw: () => [order],
      $transaction: (run: (tx: unknown) => unknown) => run(db),
      productionOrderAppearanceChecks: {
        findUnique: () => null,
        create,
        findUniqueOrThrow: () => ({ id: 42 }),
      },
      productionOrderAppearanceCheckPhotos: { create: addPhoto },
      users: { findUnique: () => ({ username: 'test' }) },
      auditLogs: { create: jest.fn() },
    };
    const storage = {
      save: (
        id: number,
        group: string,
        files: Express.Multer.File[],
        persist: (keys: string[]) => Promise<unknown>,
      ) => persist(files.map((_, i) => `${id}/${group}/${i}`)),
    };
    const service = new AppearanceChecksService(
      db as unknown as PrismaService,
      storage as unknown as ProductionPhotoStorageService,
    );
    return { service, addPhoto, create };
  }

  it.each(['PASS', 'FAIL'] as const)(
    'attaches multiple photos to a %s check',
    async (status) => {
      const { service, addPhoto, create } = setup();
      await service.save(1, 2, 'upload', { ...input, status }, photos);
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ kind: 'DATE_PRINT', status }),
        }),
      );
      expect(create).toHaveBeenCalledTimes(1);
      expect(addPhoto).toHaveBeenCalledTimes(2);
      for (const index of [0, 1]) {
        expect(addPhoto).toHaveBeenNthCalledWith(index + 1, {
          select: { id: true },
          data: {
            appearance_check_id: 42,
            upload_id: 'upload',
            storage_key: `1/appearance/${index}`,
          },
        });
      }
    },
  );

  it('requires images and an explicit result', async () => {
    const { service, create } = setup();
    await expect(
      service.save(1, 2, 'upload', { ...input, status: 'FAIL' }, []),
    ).rejects.toThrow(BadRequestException);
    await expect(service.save(1, 2, 'upload', input, [])).rejects.toThrow(
      BadRequestException,
    );
    await expect(
      service.save(
        1,
        2,
        'upload',
        { kind: 'DATE_PRINT', unit_1_result: 'PASS' },
        photos,
      ),
    ).rejects.toThrow(BadRequestException);
    expect(create).not.toHaveBeenCalled();
  });

  it('blocks submissions after completion', async () => {
    const { service } = setup(true);
    await expect(service.save(1, 2, 'upload', input, photos)).rejects.toThrow(
      ConflictException,
    );
  });
});
