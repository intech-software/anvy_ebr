import { Module } from '@nestjs/common';
import { AccessControlModule } from '../access-control/access-control.module';
import { AuthModule } from '../auth/auth.module';
import { RoleScopeSettingsService } from './role-scope-settings.service';
import { SettingsController } from './settings.controller';
import { SettingsService } from './settings.service';
import { NetworkController } from './network.controller';

@Module({
  imports: [AuthModule, AccessControlModule],
  controllers: [SettingsController, NetworkController],
  providers: [SettingsService, RoleScopeSettingsService],
})
export class SettingsModule {}
