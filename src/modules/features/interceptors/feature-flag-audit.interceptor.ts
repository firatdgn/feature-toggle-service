import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, from, switchMap } from 'rxjs';
import { Request } from 'express';
import { FeatureFlagsService } from '../services/feature-flags.service';
import { ActorType } from '../enums/actor-type.enum';
import { AuditAction } from '../enums/audit-action.enum';
import { FeatureFlagResponseDto } from '../dto/feature-flag-response.dto';
import { FeatureFlagAuditLogCacher } from '../cachers/feature-flag-audit-log.cacher';
import { MetricsService } from '../../../shared/modules/metrics/metrics.service';
import { AuthenticatedUser } from 'src/shared/interfaces/authenticated-user.interface';

interface RequestWithUser extends Request {
  user?: AuthenticatedUser;
}

interface UpsertResponse {
  response: FeatureFlagResponseDto;
  before: Record<string, unknown> | null;
  isUpdate: boolean;
}

@Injectable()
export class FeatureFlagAuditInterceptor implements NestInterceptor {
  constructor(
    private readonly featureFlagsService: FeatureFlagsService,
    private readonly auditLogCacher: FeatureFlagAuditLogCacher,
    private readonly metricsService: MetricsService,
  ) { }

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<FeatureFlagResponseDto>> {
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
    const params = request.params;

    // For DELETE, capture "before" state now (using validated UUID from ParseUUIDPipe)
    let deleteBeforeState: Record<string, unknown> | null = null;
    if (method === 'DELETE' && params.id) {
      const existingFlag = await this.featureFlagsService.findFeatureFlagById(params.id as string);
      if (existingFlag) {
        deleteBeforeState = this.featureFlagsService.featureFlagToSnapshot(existingFlag);
      }
    }

    return next.handle().pipe(
      switchMap((result: UpsertResponse | FeatureFlagResponseDto) => {
        return from(this.handleResponse(result, method, actorId, actorType, deleteBeforeState));
      }),
    );
  }

  private async handleResponse(
    result: UpsertResponse | FeatureFlagResponseDto,
    method: string,
    actorId: string,
    actorType: ActorType,
    deleteBeforeState: Record<string, unknown> | null,
  ): Promise<FeatureFlagResponseDto> {
    // Handle DELETE response
    if (method === 'DELETE') {
      const response = result as FeatureFlagResponseDto;
      if (response?.id) {
        await this.featureFlagsService.createAuditLog(
          response.id,
          response.tenantId,
          AuditAction.DELETE,
          actorId,
          actorType,
          deleteBeforeState,
          null,
        );
        await this.auditLogCacher.deleteByTenant(response.tenantId);

        // Track delete operation metric
        this.metricsService.incrementOperations('delete', response.tenantId, response.env);
      }
      return response;
    }

    // Handle POST/upsert response
    const upsertResult = result as UpsertResponse;
    const response = upsertResult.response;

    if (response?.id) {
      const action = upsertResult.isUpdate ? AuditAction.UPDATE : AuditAction.CREATE;
      const after = {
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

      await this.featureFlagsService.createAuditLog(
        response.id,
        response.tenantId,
        action,
        actorId,
        actorType,
        upsertResult.before,
        after,
      );
      await this.auditLogCacher.deleteByTenant(response.tenantId);

      // Track create/update operation metric
      const operation = upsertResult.isUpdate ? 'update' : 'create';
      this.metricsService.incrementOperations(operation, response.tenantId, response.env);
    }

    // Return only the response DTO (not the full upsert result)
    return response;
  }
}
