import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { Request } from 'express';
import { FeatureFlagsService } from '../services/feature-flags.service';
import { ActorType } from '../enums/actor-type.enum';
import { AuditAction } from '../enums/audit-action.enum';
import { FeatureFlagAuditLogCacher } from '../cachers/feature-flag-audit-log.cacher';
import { AuthenticatedUser } from 'src/shared/interfaces/authenticated-user.interface';
import { Env } from 'src/modules/core/enums/env.enums';
import {
  PromoteFeatureFlagsResponseDto,
  PromoteFeatureFlagsExecuteResponseDto,
  PromoteItem,
} from '../dto/promote-feature-flags-response.dto';

interface RequestWithUser extends Request {
  user?: AuthenticatedUser;
}

// Snapshot of target flags before promotion
interface TargetFlagSnapshot {
  featureId: string;
  snapshot: Record<string, unknown>;
}

@Injectable()
export class PromotionAuditInterceptor implements NestInterceptor {
  constructor(
    private readonly featureFlagsService: FeatureFlagsService,
    private readonly auditLogCacher: FeatureFlagAuditLogCacher,
  ) { }

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();

    const user = request.user;
    if (!user) {
      return next.handle();
    }

    const actorId = user.id;
    const actorType = user.isAdmin ? ActorType.ADMIN : ActorType.TENANT;
    const tenantId = user.isAdmin ? request.body.tenantId : user.tenantId;
    const targetEnv: Env = request.body.targetEnv;
    const dryRun: boolean = request.body.dryRun;

    // Skip capturing state for dry-run requests
    if (dryRun) {
      return next.handle();
    }

    // Capture target environment state BEFORE promotion
    const targetFlagsBefore = await this.captureTargetState(tenantId, targetEnv);

    return next.handle().pipe(
      tap(async (response: PromoteFeatureFlagsResponseDto) => {
        // Skip if dry-run or no response
        if (!response || response.dryRun === true) {
          return;
        }

        // At this point, response is PromoteFeatureFlagsExecuteResponseDto
        const executeResponse = response as PromoteFeatureFlagsExecuteResponseDto;

        // Create audit logs for created flags (before = null)
        await this.createAuditLogsForCreated(
          executeResponse.created,
          tenantId,
          targetEnv,
          actorId,
          actorType,
        );

        // Create audit logs for updated flags (before = captured state)
        await this.createAuditLogsForUpdated(
          executeResponse.updated,
          tenantId,
          targetEnv,
          actorId,
          actorType,
          targetFlagsBefore,
        );

        // Invalidate audit log cache
        if (tenantId) {
          await this.auditLogCacher.deleteByTenant(tenantId);
        }
      }),
    );
  }

  private async captureTargetState(
    tenantId: string,
    targetEnv: Env,
  ): Promise<Map<string, TargetFlagSnapshot>> {
    const targetFlags = await this.featureFlagsService.findFlagsByTenantAndEnv(
      tenantId,
      targetEnv,
    );

    const snapshotMap = new Map<string, TargetFlagSnapshot>();
    for (const flag of targetFlags) {
      snapshotMap.set(flag.feature.id, {
        featureId: flag.feature.id,
        snapshot: this.featureFlagsService.featureFlagToSnapshot(flag),
      });
    }

    return snapshotMap;
  }

  private async createAuditLogsForCreated(
    items: PromoteItem[],
    tenantId: string,
    targetEnv: Env,
    actorId: string,
    actorType: ActorType,
  ): Promise<void> {
    for (const item of items) {
      const targetFlag = await this.featureFlagsService.findExistingFlag(
        item.featureId,
        tenantId,
        targetEnv,
      );

      if (!targetFlag) {
        continue;
      }

      const after = this.featureFlagsService.featureFlagToSnapshot(targetFlag);

      await this.featureFlagsService.createAuditLog(
        targetFlag.id,
        tenantId,
        AuditAction.CREATE,
        actorId,
        actorType,
        null,
        after,
      );
    }
  }

  private async createAuditLogsForUpdated(
    items: PromoteItem[],
    tenantId: string,
    targetEnv: Env,
    actorId: string,
    actorType: ActorType,
    targetFlagsBefore: Map<string, TargetFlagSnapshot>,
  ): Promise<void> {
    for (const item of items) {
      const targetFlag = await this.featureFlagsService.findExistingFlag(
        item.featureId,
        tenantId,
        targetEnv,
      );

      if (!targetFlag) {
        continue;
      }

      // Get the before state from captured snapshots
      const beforeSnapshot = targetFlagsBefore.get(item.featureId);
      const before = beforeSnapshot?.snapshot ?? null;
      const after = this.featureFlagsService.featureFlagToSnapshot(targetFlag);

      await this.featureFlagsService.createAuditLog(
        targetFlag.id,
        tenantId,
        AuditAction.UPDATE,
        actorId,
        actorType,
        before,
        after,
      );
    }
  }
}
