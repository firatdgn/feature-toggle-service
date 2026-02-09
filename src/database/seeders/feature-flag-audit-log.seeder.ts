import { DataSource } from 'typeorm';
import { FeatureFlagAuditLog } from '../../modules/features/entities/feature-flag-audit-log.entity';
import { FeatureFlag } from '../../modules/features/entities/feature-flag.entity';
import { AdminUser } from '../../modules/users/entities/admin-user.entity';
import { ActorType } from '../../modules/features/enums/actor-type.enum';
import { AuditAction } from '../../modules/features/enums/audit-action.enum';

export async function seedFeatureFlagAuditLogs(dataSource: DataSource): Promise<void> {
  const auditLogRepository = dataSource.getRepository(FeatureFlagAuditLog);
  const featureFlagRepository = dataSource.getRepository(FeatureFlag);
  const adminUserRepository = dataSource.getRepository(AdminUser);

  const adminUser = await adminUserRepository.findOne({
    where: { email: 'admin@zebraelectronics.com' },
  });

  const featureFlags = await featureFlagRepository.find({
    relations: ['tenant', 'feature'],
    take: 3,
  });

  if (!adminUser || featureFlags.length === 0) {
    console.log('Admin user or feature flags not found. Skipping audit log seeding.');
    return;
  }

  for (const flag of featureFlags) {
    const existingLog = await auditLogRepository.findOne({
      where: {
        featureFlagId: flag.id,
        action: AuditAction.CREATE,
      },
    });

    if (existingLog) {
      console.log(`Audit log already exists for feature flag: ${flag.feature.name} (${flag.env})`);
      continue;
    }

    const afterSnapshot = {
      id: flag.id,
      featureId: flag.feature.id,
      featureName: flag.feature.name,
      tenantId: flag.tenant.id,
      tenantName: flag.tenant.name,
      env: flag.env,
      enabled: flag.enabled,
      limit: flag.limit,
    };

    const auditLog = auditLogRepository.create({
      featureFlagId: flag.id,
      tenantId: flag.tenant.id,
      env: flag.env,
      action: AuditAction.CREATE,
      actorId: adminUser.id,
      actorType: ActorType.ADMIN,
      before: null,
      after: afterSnapshot,
    });

    await auditLogRepository.save(auditLog);
    console.log(`Audit log created for feature flag: ${flag.feature.name} (${flag.env})`);
  }
}
