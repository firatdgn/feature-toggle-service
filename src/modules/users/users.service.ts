import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { TenantUser } from './entities/tenant-user.entity';
import { Repository } from 'typeorm';
import { AdminUser } from './entities/admin-user.entity';
import {
  hashPassword,
  validatePassword,
} from '../../shared/utils/crypto.util';
import { CreateAdminUserData } from './interfaces/create-admin-user-data.interface';
import { CreateTenantUserData } from './interfaces/create-tenant-user-data.interface';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(TenantUser)
    private tenantUserRepository: Repository<TenantUser>,
    @InjectRepository(AdminUser)
    private adminUserRepository: Repository<AdminUser>,
  ) { }

  async findAdminByEmail(email: string): Promise<AdminUser | null> {
    return this.adminUserRepository.findOne({ where: { email } });
  }

  async findTenantUserByEmail(email: string): Promise<TenantUser | null> {
    return this.tenantUserRepository.findOne({
      where: { email },
      relations: ['tenant'],
    });
  }

  validatePassword(plainPassword: string, hashedPassword: string): boolean {
    return validatePassword(plainPassword, hashedPassword);
  }

  hashPassword(password: string): string {
    return hashPassword(password);
  }

  async createAdminUser(data: CreateAdminUserData): Promise<AdminUser> {
    const existingUser = await this.findAdminByEmail(data.email);
    if (existingUser) {
      throw new ConflictException('Admin user with this email already exists');
    }

    const hashedPassword = this.hashPassword(data.password);
    const adminUser = this.adminUserRepository.create({
      name: data.name,
      email: data.email,
      password: hashedPassword,
    });

    return this.adminUserRepository.save(adminUser);
  }

  async createTenantUser(data: CreateTenantUserData): Promise<TenantUser> {
    const existingUser = await this.findTenantUserByEmail(data.email);
    if (existingUser) {
      throw new ConflictException('Tenant user with this email already exists');
    }

    const hashedPassword = this.hashPassword(data.password);
    const tenantUser = this.tenantUserRepository.create({
      name: data.name,
      email: data.email,
      password: hashedPassword,
      tenant: { id: data.tenantId },
    });

    const saved = await this.tenantUserRepository.save(tenantUser);

    // Reload with tenant relation
    return this.tenantUserRepository.findOneOrFail({
      where: { id: saved.id },
      relations: ['tenant'],
    });
  }
}
