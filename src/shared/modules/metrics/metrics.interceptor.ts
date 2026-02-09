import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { MetricsService } from './metrics.service';
import { Request, Response } from 'express';

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(private readonly metricsService: MetricsService) { }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    const startTime = Date.now();

    const method = request.method;
    const endpoint = request.route?.path || request.path;

    return next.handle().pipe(
      tap({
        next: () => {
          const durationSeconds = (Date.now() - startTime) / 1000;
          const status = response.statusCode;

          this.metricsService.incrementRequests(method, endpoint, status);
          this.metricsService.observeRequestDuration(
            method,
            endpoint,
            status,
            durationSeconds,
          );
        },
        error: () => {
          const durationSeconds = (Date.now() - startTime) / 1000;
          const status = response.statusCode || 500;

          this.metricsService.incrementRequests(method, endpoint, status);
          this.metricsService.observeRequestDuration(
            method,
            endpoint,
            status,
            durationSeconds,
          );
        },
      }),
    );
  }
}
