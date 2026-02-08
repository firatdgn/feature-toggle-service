import { registerAs } from '@nestjs/config';

export const rateLimitConfig = registerAs('rateLimit', () => ({
  burst: {
    bucketCapacity:
      parseInt(process.env.RATE_LIMIT_BURST_CAPACITY!, 10) || 10,
    refillRate: parseInt(process.env.RATE_LIMIT_BURST_REFILL_RATE!, 10) || 10,
    refillInterval:
      parseInt(process.env.RATE_LIMIT_BURST_INTERVAL!, 10) || 1000,
  },
  sustained: {
    bucketCapacity:
      parseInt(process.env.RATE_LIMIT_SUSTAINED_CAPACITY!, 10) || 100,
    refillRate:
      parseInt(process.env.RATE_LIMIT_SUSTAINED_REFILL_RATE!, 10) || 100,
    refillInterval:
      parseInt(process.env.RATE_LIMIT_SUSTAINED_INTERVAL!, 10) || 60000,
  },
}));
