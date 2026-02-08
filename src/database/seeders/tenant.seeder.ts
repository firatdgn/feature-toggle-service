import { DataSource } from 'typeorm';
import { Tenant } from '../../modules/tenants/entities/tenant.entity';

const TENANTS = [
  { name: 'Zebra Electronics' },
  { name: 'Acme Corp' },
  { name: 'TechStart Inc' },
];

export async function seedTenants(dataSource: DataSource): Promise<void> {
  const tenantRepository = dataSource.getRepository(Tenant);

  for (const tenantData of TENANTS) {
    const existingTenant = await tenantRepository.findOne({
      where: { name: tenantData.name },
    });

    if (existingTenant) {
      console.log(`Tenant already exists: ${tenantData.name}`);
    } else {
      const tenant = tenantRepository.create(tenantData);
      await tenantRepository.save(tenant);
      console.log(`Tenant created: ${tenantData.name}`);
    }
  }
}
