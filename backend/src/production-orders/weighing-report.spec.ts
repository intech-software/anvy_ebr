import { AppearanceKind, EquipmentType } from '@prisma/client';

import { itemFeatures } from '../items/item-features';
import { PrismaService } from '../prisma.service';
import { ProductionOrdersService } from './production-orders.service';
import { ProductionPhotoStorageService } from './production-photo-storage.service';
import { WeighingReportService } from './weighing-report.service';

describe('production photo PDF', () => {
  const record = {
    created_at: new Date(),
    checker_name: 'An',
    created_by_name: 'An',
    photographer_name: 'An',
  };
  const photo = (storage_key: string) => ({ storage_key });
  const db = {
    productionOrderWeighingPhotos: {
      findMany: () => [
        {
          ...record,
          id: 1,
          weighing_id: '1',
          material: { id: 2, material_name: 'A' },
        },
      ],
      findUnique: () => photo('weigh'),
    },
    productionOrderHygieneChecks: {
      findMany: () => [
        {
          ...record,
          object_name: 'A',
          photos: [photo('hygiene'), photo('hygiene2')],
        },
      ],
    },
    productionOrderMixingStepPhotos: {
      findMany: () => [
        {
          ...record,
          ...photo('mixing'),
          step: { step_name: 'B', stage: { stage_name: 'A', record_id: 1 } },
        },
      ],
    },
    productionOrderEquipmentParameters: {
      findMany: () =>
        Object.values(EquipmentType).map((equipment_type) => ({
          ...record,
          equipment_type,
          photos: [photo(equipment_type)],
        })),
    },
    productionOrderAppearanceChecks: {
      findMany: () =>
        Object.values(AppearanceKind).map((kind) => ({
          ...record,
          kind,
          photos: [photo(kind)],
        })),
    },
  };

  async function photoKeys(features: ReturnType<typeof itemFeatures>) {
    const service = new WeighingReportService(
      db as unknown as PrismaService,
      {} as ProductionOrdersService,
      {} as ProductionPhotoStorageService,
    );
    const photos = await service['collectPhotos'](7, features);
    return photos.map((photo) =>
      'weighing' in photo ? 'weigh' : photo.storage_key,
    );
  }
  it('includes every photo in button order, including date print', async () => {
    expect(await photoKeys(itemFeatures({}))).toEqual([
      'weigh',
      'hygiene',
      'hygiene2',
      'mixing',
      'TABLET_PRESS',
      'TABLET',
      'FILM_COATER',
      'FILM_COATED_TABLET',
      'BLISTER_PACKER',
      'BLISTER',
      'BAG_PACKER',
      'BAG',
      'BOTTLE_PACKER',
      'BOTTLE',
      'AMPOULE_PACKER',
      'AMPOULE',
      'DATE_PRINT',
    ]);
  });

  it('respects custom order and disabled buttons within shared sections', async () => {
    const features = itemFeatures({}).map((f) => ({
      ...f,
      enabled: ['TABLET', 'DATE_PRINT', 'BAG_PACKER'].includes(f.key),
      order: f.key === 'DATE_PRINT' ? 0 : f.order,
    }));
    expect(await photoKeys(features)).toEqual([
      'DATE_PRINT',
      'TABLET',
      'BAG_PACKER',
    ]);
  });

  it('returns no photo pages when only download is enabled', async () => {
    expect(
      await photoKeys(itemFeatures({}).filter((f) => f.key === 'download')),
    ).toEqual([]);
  });
});
