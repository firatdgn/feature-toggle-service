import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import Redis from 'ioredis';
import { REDIS_RATE_LIMIT_CLIENT } from '../redis/redis.provider';
import { rateLimitConfig } from '../../../config/rate-limit.config';
import { RateLimitResult } from './interfaces/rate-limit-result.interface';
import { TokenBucketConfig } from './interfaces/token-bucket-config.interface';

@Injectable()
export class RateLimitService {
  private readonly burstConfig: TokenBucketConfig;
  private readonly sustainedConfig: TokenBucketConfig;

  constructor(
    @Inject(REDIS_RATE_LIMIT_CLIENT) private readonly redis: Redis,
    @Inject(rateLimitConfig.KEY)
    config: ConfigType<typeof rateLimitConfig>,
  ) {
    this.burstConfig = config.burst;
    this.sustainedConfig = config.sustained;
  }

  async isAllowed(key: string): Promise<RateLimitResult> {
    const burstResult = await this.checkBucket(
      `rate:burst:${key}`,
      this.burstConfig,
    );

    if (!burstResult.allowed) {
      return burstResult;
    }

    const sustainedResult = await this.checkBucket(
      `rate:sustained:${key}`,
      this.sustainedConfig,
    );

    return sustainedResult;
  }

  private async checkBucket(
    bucketKey: string,
    config: TokenBucketConfig,
  ): Promise<RateLimitResult> {
    const now = Date.now();
    const { bucketCapacity, refillRate, refillInterval } = config;

    /**
     * Token Bucket Algorithm implemented in Lua for atomic execution on Redis.
     *
     * WHY LUA SCRIPT?
     * - Lua scripts run atomically on Redis server, preventing race conditions
     * - Multiple clients can safely call this without corrupting bucket state
     * - All operations (read, calculate, write) happen in a single atomic transaction
     *
     * HOW TOKEN BUCKET WORKS:
     * - A "bucket" holds tokens up to a maximum capacity
     * - Each request consumes 1 token
     * - Tokens are refilled at a constant rate over time
     * - If bucket is empty, request is denied (rate limited)
     *
     * PARAMETERS:
     * - KEYS[1]: Redis key for this bucket (e.g., "rate:burst:tenant:123")
     * - ARGV[1]: capacity - Maximum tokens the bucket can hold (burst limit)
     * - ARGV[2]: refill_rate - Number of tokens added per refill interval
     * - ARGV[3]: refill_interval - Time in milliseconds between refills
     * - ARGV[4]: now - Current timestamp in milliseconds
     *
     * RETURNS: [allowed, remaining_tokens, reset_time_seconds, capacity]
     */
    const luaScript = `
      -- Parse input parameters
      local bucket_key = KEYS[1]
      local capacity = tonumber(ARGV[1])
      local refill_rate = tonumber(ARGV[2])
      local refill_interval = tonumber(ARGV[3])
      local now = tonumber(ARGV[4])

      -- Get current bucket state (tokens count and last refill timestamp)
      local bucket = redis.call('HMGET', bucket_key, 'tokens', 'last_refill')
      local tokens = tonumber(bucket[1])
      local last_refill = tonumber(bucket[2])

      -- Initialize bucket if it doesn't exist (first request)
      if tokens == nil then
        tokens = capacity
        last_refill = now
      end

      -- Calculate how many refill intervals have passed since last refill
      local elapsed = now - last_refill
      local refills = math.floor(elapsed / refill_interval)
      
      -- Add tokens based on elapsed time (capped at capacity)
      if refills > 0 then
        tokens = math.min(capacity, tokens + (refills * refill_rate))
        last_refill = last_refill + (refills * refill_interval)
      end

      -- Check if request is allowed (has at least 1 token)
      local allowed = 0
      if tokens >= 1 then
        tokens = tokens - 1
        allowed = 1
      end

      -- Persist updated bucket state to Redis
      redis.call('HMSET', bucket_key, 'tokens', tokens, 'last_refill', last_refill)
      
      -- Set expiry to auto-cleanup inactive buckets (2x refill interval)
      redis.call('PEXPIRE', bucket_key, refill_interval * 2)

      -- Calculate seconds until next token is available
      local next_refill = last_refill + refill_interval
      local reset_time = math.ceil((next_refill - now) / 1000)
      if reset_time < 0 then reset_time = 0 end

      return {allowed, tokens, reset_time, capacity}
    `;

    const result = (await this.redis.eval(
      luaScript,
      1,
      bucketKey,
      bucketCapacity,
      refillRate,
      refillInterval,
      now,
    )) as number[];

    return {
      allowed: result[0] === 1,
      remaining: Math.floor(result[1]),
      resetTime: result[2],
      limit: result[3],
    };
  }
}
