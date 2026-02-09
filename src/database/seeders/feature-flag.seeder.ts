import { DataSource, DeepPartial } from 'typeorm';
import { FeatureFlag } from '../../modules/features/entities/feature-flag.entity';
import { Feature } from '../../modules/features/entities/feature.entity';
import { Tenant } from '../../modules/tenants/entities/tenant.entity';
import { Env } from '../../modules/core/enums/env.enums';

export async function seedFeatureFlags(dataSource: DataSource): Promise<void> {
  const featureFlagRepository = dataSource.getRepository(FeatureFlag);
  const featureRepository = dataSource.getRepository(Feature);
  const tenantRepository = dataSource.getRepository(Tenant);

  const zebraTenant = await tenantRepository.findOne({
    where: { name: 'Zebra Electronics' },
  });
  const acmeTenant = await tenantRepository.findOne({
    where: { name: 'Acme Corp' },
  });

  const darkModeFeature = await featureRepository.findOne({
    where: { name: 'dark-mode' },
  });
  const newDashboardFeature = await featureRepository.findOne({
    where: { name: 'new-dashboard' },
  });
  const betaFeaturesFeature = await featureRepository.findOne({
    where: { name: 'beta-features' },
  });

  if (!zebraTenant || !acmeTenant || !darkModeFeature || !newDashboardFeature || !betaFeaturesFeature) {
    console.log('Required tenants or features not found. Skipping feature flag seeding.');
    return;
  }

  const featureFlags = [
    {
      tenant: zebraTenant,
      feature: darkModeFeature,
      env: Env.PRODUCTION,
      enabled: true,
      limit: [{ type: 'percentage', rollout: 100 }],
    },
    {
      tenant: zebraTenant,
      feature: newDashboardFeature,
      env: Env.STAGING,
      enabled: true,
      limit: [{ type: 'percentage', rollout: 50 }],
    },
    {
      tenant: zebraTenant,
      feature: betaFeaturesFeature,
      env: Env.DEV,
      enabled: true,
      limit: [{ type: 'user', target: ['user-1', 'user-2'] }],
    },
    {
      tenant: acmeTenant,
      feature: darkModeFeature,
      env: Env.PRODUCTION,
      enabled: false,
      limit: null,
    },
  ];

  for (const flagData of featureFlags) {
    const existingFlag = await featureFlagRepository.findOne({
      where: {
        tenant: { id: flagData.tenant.id },
        feature: { id: flagData.feature.id },
        env: flagData.env,
      },
    });

    if (existingFlag) {
      console.log(`Feature flag already exists: ${flagData.feature.name} for ${flagData.tenant.name} (${flagData.env})`);
    } else {
      const featureFlag = featureFlagRepository.create(flagData as DeepPartial<FeatureFlag>);
      await featureFlagRepository.save(featureFlag);
      console.log(`Feature flag created: ${flagData.feature.name} for ${flagData.tenant.name} (${flagData.env})`);
    }
  }
}
