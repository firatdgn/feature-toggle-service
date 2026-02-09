import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { join } from 'path';
import * as dotenv from 'dotenv';
import { seedAdminUser } from './admin-user.seeder';
import { seedTenants } from './tenant.seeder';
import { seedTenantUsers } from './tenant-user.seeder';
import { seedFeatures } from './feature.seeder';
import { seedFeatureFlags } from './feature-flag.seeder';
import { seedFeatureFlagAuditLogs } from './feature-flag-audit-log.seeder';

dotenv.config();

const dataSource = new DataSource({
  type: 'postgres',
  host: process.env.POSTGRES_HOST,
  port: Number(process.env.POSTGRES_PORT ?? 5432),
  username: process.env.POSTGRES_USERNAME,
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB,
  entities: [join(__dirname, '../../**/*.entity.ts')],
  synchronize: false,
});

async function runSeeders(): Promise<void> {
  try {
    console.log('Initializing database connection...');
    await dataSource.initialize();
    console.log('Running seeders...');

    // Seeder Functions (order matters due to dependencies)
    await seedAdminUser(dataSource);
    await seedTenants(dataSource);
    await seedTenantUsers(dataSource);
    await seedFeatures(dataSource);
    await seedFeatureFlags(dataSource);
    await seedFeatureFlagAuditLogs(dataSource);

    console.log('All seeders completed successfully!');
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  } finally {
    await dataSource.destroy();
  }
}

runSeeders();
