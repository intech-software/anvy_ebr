import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ProductionOrderImportToken } from './production-order-import-token';
import { ProductionOrdersController } from './production-orders.controller';
import { ProductionOrdersService } from './production-orders.service';
import {
  WeighingPhotosController,
  WeighingPhotoUploadGuard,
} from './weighing-photos.controller';
import { WeighingPhotosService } from './weighing-photos.service';

@Module({
  imports: [AuthModule],
  controllers: [ProductionOrdersController, WeighingPhotosController],
  providers: [
    ProductionOrdersService,
    ProductionOrderImportToken,
    WeighingPhotosService,
    WeighingPhotoUploadGuard,
  ],
})
export class ProductionOrdersModule {}
