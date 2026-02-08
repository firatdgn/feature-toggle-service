import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { redisConfig } from '../../../config/redis.config';
import {
  redisRateLimitProvider,
  redisCacheProvider,
  REDIS_RATE_LIMIT_CLIENT,
  REDIS_CACHE_CLIENT,
} from './redis.provider';

@Global()
@Module({
  imports: [ConfigModule.forFeature(redisConfig)],
  providers: [redisRateLimitProvider, redisCacheProvider],
  exports: [REDIS_RATE_LIMIT_CLIENT, REDIS_CACHE_CLIENT],
})
export class RedisModule { }
