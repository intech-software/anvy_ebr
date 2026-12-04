import { Module } from '@nestjs/common';
import { AccessControlModule } from '../access-control/access-control.module';
import { AuthModule } from '../auth/auth.module';
import { RoleScopeSettingsService } from './role-scope-settings.service';
import { SettingsController } from './settings.controller';
import { SettingsService } from './settings.service';

@Module({
  imports: [AuthModule, AccessControlModule],
  controllers: [SettingsController],
  providers: [SettingsService, RoleScopeSettingsService],
})
export class SettingsModule {}
