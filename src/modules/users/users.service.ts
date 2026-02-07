import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { TenantUser } from './entities/tenant-user.entity';
import { Repository } from 'typeorm';
import { AdminUser } from './entities/admin-user.entity';
import {
  hashPassword,
  validatePassword,
} from '../../shared/utils/crypto.util';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(TenantUser)
    private tenantUserRepository: Repository<TenantUser>,
    @InjectRepository(AdminUser)
    private adminUserRepository: Repository<AdminUser>,
  ) {}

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
}
