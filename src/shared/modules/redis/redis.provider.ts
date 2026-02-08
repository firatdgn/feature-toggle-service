import { Provider } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import Redis from 'ioredis';
import { redisConfig } from '../../../config/redis.config';

export const REDIS_RATE_LIMIT_CLIENT = 'REDIS_RATE_LIMIT_CLIENT';
export const REDIS_CACHE_CLIENT = 'REDIS_CACHE_CLIENT';

export const redisRateLimitProvider: Provider = {
  provide: REDIS_RATE_LIMIT_CLIENT,
  inject: [redisConfig.KEY],
  useFactory: (config: ConfigType<typeof redisConfig>): Redis => {
    return new Redis({
      host: config.host,
      port: config.port,
      db: config.dbRateLimit,
    });
  },
};

export const redisCacheProvider: Provider = {
  provide: REDIS_CACHE_CLIENT,
  inject: [redisConfig.KEY],
  useFactory: (config: ConfigType<typeof redisConfig>): Redis => {
    return new Redis({
      host: config.host,
      port: config.port,
      db: config.dbCache,
    });
  },
};
