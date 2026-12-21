import { Module } from '@nestjs/common';
import { AccessControlModule } from '../access-control/access-control.module';
import { AuthModule } from '../auth/auth.module';
import { HygieneChecksController } from './hygiene-checks.controller';
import { AppearanceChecksController } from './appearance-checks.controller';
import { EquipmentParametersController } from './equipment-parameters.controller';
import { HygieneChecksService } from './hygiene-checks.service';
import { AppearanceChecksService } from './appearance-checks.service';
import { EquipmentParametersService } from './equipment-parameters.service';
import { MixingRecordsController } from './mixing-records.controller';
import { MixingRecordsService } from './mixing-records.service';
import { ProductionPhotoUploadGuard } from './production-photo-upload';
import { ProductionPhotoStorageService } from './production-photo-storage.service';
import { ProductionOrderImportToken } from './production-order-import-token';
import { ProductionOrdersController } from './production-orders.controller';
import { ProductionOrdersService } from './production-orders.service';
import { WeighingPhotosController } from './weighing-photos.controller';
import { WeighingPhotosService } from './weighing-photos.service';
import { WeighingReportService } from './weighing-report.service';

@Module({
  imports: [AuthModule, AccessControlModule],
  controllers: [
    ProductionOrdersController,
    WeighingPhotosController,
    HygieneChecksController,
    AppearanceChecksController,
    EquipmentParametersController,
    MixingRecordsController,
  ],
  providers: [
    ProductionOrdersService,
    ProductionOrderImportToken,
    WeighingPhotosService,
    WeighingReportService,
    ProductionPhotoUploadGuard,
    ProductionPhotoStorageService,
    HygieneChecksService,
    AppearanceChecksService,
    EquipmentParametersService,
    MixingRecordsService,
  ],
})
export class ProductionOrdersModule {}
