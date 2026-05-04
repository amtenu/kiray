import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-redis-store';

@Module({
  imports: [
    CacheModule.registerAsync({
      isGlobal: true, //available everywhere in  this app
      // eslint-disable-next-line @typescript-eslint/require-await
      useFactory: async () => ({
        store: redisStore,
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
        ttl: 300, // cache expires after 5 minutes
      }),
    }),
  ],
  exports: [CacheModule],
})
export class RedisModule {}
