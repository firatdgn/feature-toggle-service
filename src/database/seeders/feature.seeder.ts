import { DataSource } from 'typeorm';
import { Feature } from '../../modules/features/entities/feature.entity';

const FEATURES = [
  { name: 'dark-mode' },
  { name: 'new-dashboard' },
  { name: 'beta-features' },
  { name: 'analytics-v2' },
];

export async function seedFeatures(dataSource: DataSource): Promise<void> {
  const featureRepository = dataSource.getRepository(Feature);

  for (const featureData of FEATURES) {
    const existingFeature = await featureRepository.findOne({
      where: { name: featureData.name },
    });

    if (existingFeature) {
      console.log(`Feature already exists: ${featureData.name}`);
    } else {
      const feature = featureRepository.create(featureData);
      await featureRepository.save(feature);
      console.log(`Feature created: ${featureData.name}`);
    }
  }
}
