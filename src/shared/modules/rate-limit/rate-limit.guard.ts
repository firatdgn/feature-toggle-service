import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { RateLimitService } from './rate-limit.service';
import { MetricsService } from '../metrics/metrics.service';
import { AuthenticatedUser } from 'src/shared/interfaces/authenticated-user.interface';

interface RequestWithUser extends Request {
  user?: AuthenticatedUser;
}

@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    private readonly rateLimitService: RateLimitService,
    private readonly metricsService: MetricsService,
  ) { }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const response = context.switchToHttp().getResponse<Response>();

    // Skip rate limiting for admin users
    if (request.user?.isAdmin) {
      return true;
    }

    const key = this.getKey(request);
    const result = await this.rateLimitService.isAllowed(key);

    response.setHeader('X-RateLimit-Limit', result.limit);
    response.setHeader('X-RateLimit-Remaining', result.remaining);
    response.setHeader('X-RateLimit-Reset', result.resetTime);

    if (!result.allowed) {
      // Track rate limit exceeded metric
      const tenantId = request.user?.tenantId || 'anonymous';
      this.metricsService.incrementRateLimitExceeded(tenantId);

      response.setHeader('Retry-After', result.resetTime);
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: 'Too many requests. Please try again later.',
          error: 'Too Many Requests',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }

  private getKey(request: RequestWithUser): string {
    // Use tenant ID if authenticated tenant user
    if (request.user?.tenantId) {
      return `tenant:${request.user.tenantId}`;
    }

    // Fall back to IP address for unauthenticated requests
    const ip =
      request.ip ||
      request.headers['x-forwarded-for'] ||
      request.socket.remoteAddress ||
      'unknown';

    return `ip:${ip}`;
  }
}
