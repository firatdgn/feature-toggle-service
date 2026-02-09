import { Global, Module } from '@nestjs/common';
import { makeCounterProvider, makeHistogramProvider } from '@willsoto/nestjs-prometheus';
import { MetricsService } from './metrics.service';

@Global()
@Module({
  providers: [
    MetricsService,
    makeCounterProvider({
      name: 'feature_flag_requests_total',
      help: 'Total number of feature flag requests',
      labelNames: ['method', 'endpoint', 'status'],
    }),
    makeCounterProvider({
      name: 'feature_flag_operations_total',
      help: 'Total number of feature flag operations',
      labelNames: ['operation', 'tenant_id', 'env'],
    }),
    makeHistogramProvider({
      name: 'http_request_duration_seconds',
      help: 'Duration of HTTP requests in seconds',
      labelNames: ['method', 'endpoint', 'status'],
      buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5],
    }),
    makeCounterProvider({
      name: 'cache_hits_total',
      help: 'Total number of cache hits',
      labelNames: ['cache_type'],
    }),
    makeCounterProvider({
      name: 'cache_misses_total',
      help: 'Total number of cache misses',
      labelNames: ['cache_type'],
    }),
    makeCounterProvider({
      name: 'rate_limit_exceeded_total',
      help: 'Total number of rate limit exceeded events',
      labelNames: ['tenant_id'],
    }),
  ],
  exports: [MetricsService],
})
export class MetricsModule { }
