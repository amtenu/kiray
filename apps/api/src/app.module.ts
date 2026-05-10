import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module';
import { ConfigModule } from './config/config.module';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { PropertyModule } from './property/property.module';
import { RedisModule } from './redis/redis.module';
import { S3Module } from './s3/s3.module';

@Module({
  imports: [
    ConfigModule,
    HealthModule,
    AuthModule,
    UserModule,
    PropertyModule,
    RedisModule,
    S3Module,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
