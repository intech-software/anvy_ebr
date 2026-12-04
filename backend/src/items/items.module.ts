import { Module } from '@nestjs/common';
import { AccessControlModule } from '../access-control/access-control.module';
import { AuthModule } from '../auth/auth.module';
import { ItemsController } from './items.controller';
import { ItemsService } from './items.service';
import { ItemSessionGuard } from './item-session.guard';

@Module({
  imports: [AuthModule, AccessControlModule],
  controllers: [ItemsController],
  providers: [ItemsService, ItemSessionGuard],
})
export class ItemsModule {}
