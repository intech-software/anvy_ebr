import { itemFeatures, readFeatureSnapshot } from '../items/item-features';
import { PrismaService } from '../prisma.service';
import { ProductionOrdersService } from './production-orders.service';
import { ProductionPhotoStorageService } from './production-photo-storage.service';

describe('production order feature snapshot', () => {
  const settings = {
    hygiene: { enabled: false, required: false, order: 3 },
    mixing: { enabled: true, required: true, order: 1 },
  };

  it('freezes the validated configuration once, including defaults and sections', async () => {
    const order = {
      item_id: 7,
      item: { featureConfig: { settings } },
      batch_size: 10,
      production_date: null,
      expiry_date: null,
      completed_at: null as Date | null,
      feature_config_snapshot: null as unknown,
    };
    const update = jest.fn(({ data }: { data: Partial<typeof order> }) =>
      Object.assign(order, data),
    );
    const records = { mixingRecords: [] as { id: number }[] };
    const db = {
      $queryRaw: () => [order],
      itemFeatureConfig: { findUnique: () => order.item.featureConfig },
      productionOrders: {
        findUnique: () => order,
        findUniqueOrThrow: () => records,
        update,
      },
      users: { findUnique: () => ({ username: 'test' }) },
      auditLogs: { create: jest.fn() },
      $transaction: (run: (tx: unknown) => unknown) => run(db),
    };
    const service = new ProductionOrdersService(
      db as unknown as PrismaService,
      {} as ProductionPhotoStorageService,
    );
    const before = (await service.get(1)).features;
    await expect(service.complete(2, 1)).rejects.toThrow('Phiếu pha chế');
    expect(update).not.toHaveBeenCalled();
    records.mixingRecords.push({ id: 1 });
    await service.complete(2, 1);
    expect(order.feature_config_snapshot).toEqual({
      version: 1,
      item_id: 7,
      captured_at: order.completed_at?.toISOString(),
      features: before,
    });
    order.item.featureConfig.settings = {
      ...settings,
      hygiene: { ...settings.hygiene, enabled: true },
    };
    await service.complete(2, 1);
    expect(update).toHaveBeenCalledTimes(1);
    expect((await service.get(1)).features).toEqual(before);
  });

  it('preserves historical labels without adding current defaults', () => {
    const features = [{ ...itemFeatures({})[0], label: 'Tên cũ' }];
    const snapshot = {
      version: 1,
      captured_at: new Date().toISOString(),
      item_id: 7,
      features,
    };
    expect(readFeatureSnapshot(snapshot, 7)).toEqual(features);
    expect(() => readFeatureSnapshot(snapshot, 8)).toThrow();
    expect(() =>
      readFeatureSnapshot({ ...snapshot, version: 99 }, 7),
    ).toThrow();
  });

  it('supports old overrides and orders without snapshots', () => {
    const legacy = itemFeatures(settings).filter(
      (f) => f.key !== 'DATE_PRINT' && f.key !== 'dateChecks',
    );
    expect(readFeatureSnapshot(settings, 7)).toEqual(legacy);
    expect(readFeatureSnapshot(null, 7)).not.toContainEqual(
      expect.objectContaining({ key: 'DATE_PRINT' }),
    );
  });
});
