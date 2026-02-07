import { DataSource } from 'typeorm';
import { AdminUser } from '../../modules/users/entities/admin-user.entity';
import { hashPassword } from '../../shared/utils/crypto.util';

export async function seedAdminUser(dataSource: DataSource): Promise<void> {
  const adminUserRepository = dataSource.getRepository(AdminUser);

  const email = 'admin@zebraelectronics.com';
  const existingUser = await adminUserRepository.findOne({ where: { email } });

  if (existingUser) {
    existingUser.name = 'Admin';
    existingUser.password = hashPassword('123');
    await adminUserRepository.save(existingUser);
    console.log(`Admin user updated: ${email}`);
  } else {
    const adminUser = adminUserRepository.create({
      name: 'Admin',
      email,
      password: hashPassword('123'),
    });
    await adminUserRepository.save(adminUser);
    console.log(`Admin user created: ${email}`);
  }
}
