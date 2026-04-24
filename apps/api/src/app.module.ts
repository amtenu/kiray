import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module';
import { ConfigModule } from './config/config.module';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { PropertyModule } from './property/property.module';

@Module({
  imports: [ConfigModule, HealthModule, AuthModule, UserModule, PropertyModule],
  controllers: [],
  providers: [],
})
export class AppModule {}
