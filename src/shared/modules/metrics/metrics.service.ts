import { Injectable } from '@nestjs/common';
import { InjectMetric } from '@willsoto/nestjs-prometheus';
import { Counter, Histogram } from 'prom-client';

@Injectable()
export class MetricsService {
  constructor(
    @InjectMetric('feature_flag_requests_total')
    private readonly requestsCounter: Counter<string>,

    @InjectMetric('feature_flag_operations_total')
    private readonly operationsCounter: Counter<string>,

    @InjectMetric('http_request_duration_seconds')
    private readonly requestDuration: Histogram<string>,

    @InjectMetric('cache_hits_total')
    private readonly cacheHitsCounter: Counter<string>,

    @InjectMetric('cache_misses_total')
    private readonly cacheMissesCounter: Counter<string>,

    @InjectMetric('rate_limit_exceeded_total')
    private readonly rateLimitExceededCounter: Counter<string>,
  ) { }

  incrementRequests(method: string, endpoint: string, status: number): void {
    this.requestsCounter.inc({ method, endpoint, status: status.toString() });
  }

  incrementOperations(operation: string, tenantId: string, env: string): void {
    this.operationsCounter.inc({ operation, tenant_id: tenantId, env });
  }

  observeRequestDuration(
    method: string,
    endpoint: string,
    status: number,
    durationSeconds: number,
  ): void {
    this.requestDuration.observe(
      { method, endpoint, status: status.toString() },
      durationSeconds,
    );
  }

  incrementCacheHit(cacheType: string): void {
    this.cacheHitsCounter.inc({ cache_type: cacheType });
  }

  incrementCacheMiss(cacheType: string): void {
    this.cacheMissesCounter.inc({ cache_type: cacheType });
  }

  incrementRateLimitExceeded(tenantId: string): void {
    this.rateLimitExceededCounter.inc({ tenant_id: tenantId });
  }
}
