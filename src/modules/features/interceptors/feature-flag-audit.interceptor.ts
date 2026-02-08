import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { Request } from 'express';
import { FeaturesService } from '../features.service';
import { ActorType } from '../enums/actor-type.enum';
import { AuditAction } from '../enums/audit-action.enum';
import { FeatureFlagResponseDto } from '../dto/feature-flag-response.dto';
import { NoChangesException } from '../exceptions/no-changes.exception';
import { FeatureFlag } from '../entities/feature-flag.entity';
import { FeatureFlagAuditLogCacher } from '../cachers/feature-flag-audit-log.cacher';

interface AuthenticatedUser {
  id: string;
  email: string;
  isAdmin: boolean;
  tenantId?: string;
}

interface RequestWithUser extends Request {
  user?: AuthenticatedUser;
}

@Injectable()
export class FeatureFlagAuditInterceptor implements NestInterceptor {
  constructor(
    private readonly featuresService: FeaturesService,
    private readonly auditLogCacher: FeatureFlagAuditLogCacher,
  ) { }

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const method = request.method;

    // Only intercept mutation methods
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      return next.handle();
    }

    const user = request.user;
    if (!user) {
      return next.handle();
    }

    const actorId = user.id;
    const actorType = user.isAdmin ? ActorType.ADMIN : ActorType.TENANT;

    // Determine how to find existing flag
    const body = request.body;
    const params = request.params;

    let before: Record<string, unknown> | null = null;

    // Try to find existing flag using route param (id) or body fields
    if (params.id) {
      const existingFlag = await this.featuresService.findFeatureFlagById(params.id as string);
      if (existingFlag) {
        before = this.featuresService.featureFlagToSnapshot(existingFlag);
      }
    } else if (body.featureId && body.env) {
      // For upsert, use body fields to find existing flag
      const tenantId = user.isAdmin ? body.tenantId : user.tenantId;
      if (tenantId) {
        const existingFlag = await this.featuresService.findExistingFlag(
          body.featureId,
          tenantId,
          body.env,
        );
        if (existingFlag) {
          // Check if there are any changes
          if (this.hasNoChanges(existingFlag, body)) {
            throw new NoChangesException();
          }
          before = this.featuresService.featureFlagToSnapshot(existingFlag);
        }
      }
    }

    // Determine action based on method and whether flag exists
    let action: AuditAction;
    if (method === 'DELETE') {
      action = AuditAction.DELETE;
    } else if (before) {
      action = AuditAction.UPDATE;
    } else {
      action = AuditAction.CREATE;
    }

    return next.handle().pipe(
      tap(async (response: FeatureFlagResponseDto) => {
        if (!response || !response.id) {
          return;
        }

        const after = method === 'DELETE' ? null : {
          id: response.id,
          featureId: response.featureId,
          featureName: response.featureName,
          tenantId: response.tenantId,
          tenantName: response.tenantName,
          env: response.env,
          enabled: response.enabled,
          limit: response.limit,
          createdAt: response.createdAt,
          updatedAt: response.updatedAt,
        };

        await this.featuresService.createAuditLog(
          response.id,
          response.tenantId,
          action,
          actorId,
          actorType,
          before,
          after,
        );

        // Invalidate audit log cache
        await this.auditLogCacher.deleteByTenant(response.tenantId);
      }),
    );
  }

  private hasNoChanges(
    existingFlag: FeatureFlag,
    body: { enabled?: boolean; limit?: unknown[]; env?: string },
  ): boolean {
    // Compare enabled
    if (body.enabled !== undefined && body.enabled !== existingFlag.enabled) {
      return false;
    }

    // Compare env
    if (body.env !== undefined && body.env !== existingFlag.env) {
      return false;
    }

    // Compare limit (deep comparison)
    const existingLimit = existingFlag.limit ?? [];
    const bodyLimit = body.limit ?? [];

    if (JSON.stringify(existingLimit) !== JSON.stringify(bodyLimit)) {
      return false;
    }

    return true;
  }
}
