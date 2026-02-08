import { Inject, Logger } from "@nestjs/common";
import { REDIS_CACHE_CLIENT } from "./redis.provider";
import Redis from "ioredis";

export abstract class BaseCache {
  protected defaultTtl = 60 * 60 * 24 // 1 day;
  protected logger = new Logger(BaseCache.name);

  constructor(
    @Inject(REDIS_CACHE_CLIENT)
    protected readonly redis: Redis,
  ) { }

  async get(key: string): Promise<string | null> {
    return await this.redis.get(key);
  }

  async set(key: string, value: string | Buffer | number, ttl: number): Promise<void> {
    await this.redis.set(key, value, 'EX', ttl);
  }

  async delete(key: string): Promise<void> {
    await this.redis.del(key);
  }

  async deleteByPattern(pattern: string): Promise<number> {
    let cursor = '0';
    let deletedCount = 0;

    do {
      const [nextCursor, keys] = await this.redis.scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        100,
      );
      cursor = nextCursor;

      if (keys.length > 0) {
        await this.redis.del(...keys);
        deletedCount += keys.length;
      }
    } while (cursor !== '0');

    return deletedCount;
  }
}