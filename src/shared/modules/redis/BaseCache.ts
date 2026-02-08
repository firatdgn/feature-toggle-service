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
    const result = await this.redis.get(key);
    return result ? JSON.parse(result) : null;
  }

  async set(key: string, value: string | Buffer | number, ttl: number): Promise<void> {
    await this.redis.set(key, value, 'EX', ttl);
  }

  async delete(key: string): Promise<void> {
    await this.redis.del(key);
  }
}