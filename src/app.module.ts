import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';
import envSchema from './config/env.schema';
import { dbConfig } from './config/db.config';
import { redisConfig } from './config/redis.config';
import { rateLimitConfig } from './config/rate-limit.config';
import { join } from 'path';
import { AuthModule } from './modules/auth/auth.module';
import { FeaturesModule } from './modules/features/features.module';
import { TenantsModule } from './modules/tenants/tenants.module';
import { RedisModule } from './shared/modules/redis/redis.module';
import { RateLimitModule } from './shared/modules/rate-limit/rate-limit.module';
import { MetricsModule } from './shared/modules/metrics/metrics.module';
import { MetricsController } from './shared/modules/metrics/metrics.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      validationSchema: envSchema,
      isGlobal: true,
      load: [dbConfig, redisConfig, rateLimitConfig],
    }),
    PrometheusModule.register({
      defaultMetrics: {
        enabled: true,
      },
      controller: MetricsController,
    }),
    TypeOrmModule.forRootAsync({
      inject: [dbConfig.KEY],
      useFactory: (db) => ({
        type: db.type,
        host: db.host,
        port: db.port,
        username: db.username,
        password: db.password,
        database: db.database,
        entities: [join(__dirname, '**/*.entity.{ts,js}')],
      }),
    }),
    RedisModule,
    AuthModule,
    FeaturesModule,
    TenantsModule,
    RateLimitModule,
    MetricsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
