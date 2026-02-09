import { DataSource } from 'typeorm';
import { TenantUser } from '../../modules/users/entities/tenant-user.entity';
import { Tenant } from '../../modules/tenants/entities/tenant.entity';
import { hashPassword } from '../../shared/utils/crypto.util';

export async function seedTenantUsers(dataSource: DataSource): Promise<void> {
  const tenantUserRepository = dataSource.getRepository(TenantUser);
  const tenantRepository = dataSource.getRepository(Tenant);

  const zebraTenant = await tenantRepository.findOne({
    where: { name: 'Zebra Electronics' },
  });
  const acmeTenant = await tenantRepository.findOne({
    where: { name: 'Acme Corp' },
  });

  if (!zebraTenant || !acmeTenant) {
    console.log('Tenants not found. Skipping tenant user seeding.');
    return;
  }

  const tenantUsers = [
    {
      name: 'John Doe',
      email: 'john@zebraelectronics.com',
      password: hashPassword('123'),
      tenant: zebraTenant,
    },
    {
      name: 'Jane Smith',
      email: 'jane@zebraelectronics.com',
      password: hashPassword('123'),
      tenant: zebraTenant,
    },
    {
      name: 'Bob Wilson',
      email: 'bob@acmecorp.com',
      password: hashPassword('123'),
      tenant: acmeTenant,
    },
  ];

  for (const userData of tenantUsers) {
    const existingUser = await tenantUserRepository.findOne({
      where: { email: userData.email },
    });

    if (existingUser) {
      console.log(`Tenant user already exists: ${userData.email}`);
    } else {
      const tenantUser = tenantUserRepository.create(userData);
      await tenantUserRepository.save(tenantUser);
      console.log(`Tenant user created: ${userData.email}`);
    }
  }
}
