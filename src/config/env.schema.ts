import Joi from 'joi';

const envSchema = Joi.object({
  // DB
  POSTGRES_HOST: Joi.string().required(),
  POSTGRES_PORT: Joi.number().port().default(5432),
  POSTGRES_USERNAME: Joi.string().required(),
  POSTGRES_PASSWORD: Joi.string().required(),
  POSTGRES_DB: Joi.string().required(),

  // JWT
  JWT_SECRET: Joi.string().required(),
  JWT_EXPIRES_IN: Joi.string().default('1d'),

  // Redis
  REDIS_HOST: Joi.string().required(),
  REDIS_PORT: Joi.number().port().default(6379),
  REDIS_DB_RATE_LIMIT: Joi.number().default(0),
  REDIS_DB_CACHE: Joi.number().default(1),

  // Rate Limit - Burst (per second)
  RATE_LIMIT_BURST_CAPACITY: Joi.number().default(10),
  RATE_LIMIT_BURST_REFILL_RATE: Joi.number().default(10),
  RATE_LIMIT_BURST_INTERVAL: Joi.number().default(1000),

  // Rate Limit - Sustained (per minute)
  RATE_LIMIT_SUSTAINED_CAPACITY: Joi.number().default(100),
  RATE_LIMIT_SUSTAINED_REFILL_RATE: Joi.number().default(100),
  RATE_LIMIT_SUSTAINED_INTERVAL: Joi.number().default(60000),
});

export default envSchema;
