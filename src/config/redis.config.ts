import { registerAs } from '@nestjs/config';

export const redisConfig = registerAs('redis', () => ({
  host: process.env.REDIS_HOST,
  port: parseInt(process.env.REDIS_PORT!, 10) || 6379,
  dbRateLimit: parseInt(process.env.REDIS_DB_RATE_LIMIT!, 10) || 0,
  dbCache: parseInt(process.env.REDIS_DB_CACHE!, 10) || 1,
}));
