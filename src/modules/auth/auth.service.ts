import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import { AdminUserResponse } from './interfaces/admin-user-response.interface';
import { TenantUserResponse } from './interfaces/tenant-user-response.interface';
import { RegisterAdminDto } from './dto/register-admin.dto';
import { RegisterTenantUserDto } from './dto/register-tenant-user.dto';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) { }

  async signInAdminUser(email: string, password: string) {
    const user = await this.usersService.findAdminByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await this.usersService.validatePassword(
      password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      isAdmin: true,
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
    };
  }

  async signInTenantUser(email: string, password: string) {
    const user = await this.usersService.findTenantUserByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = this.usersService.validatePassword(
      password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      isAdmin: false,
      tenantId: user.tenant.id,
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
    };
  }

  async registerAdminUser(dto: RegisterAdminDto): Promise<AdminUserResponse> {
    const adminUser = await this.usersService.createAdminUser({
      name: dto.name,
      email: dto.email,
      password: dto.password,
    });

    return {
      id: adminUser.id,
      name: adminUser.name,
      email: adminUser.email,
      createdAt: adminUser.createdAt,
      updatedAt: adminUser.updatedAt,
    };
  }

  async registerTenantUser(
    dto: RegisterTenantUserDto,
    tenantId: string,
  ): Promise<TenantUserResponse> {
    const tenantUser = await this.usersService.createTenantUser({
      name: dto.name,
      email: dto.email,
      password: dto.password,
      tenantId,
    });

    return {
      id: tenantUser.id,
      name: tenantUser.name,
      email: tenantUser.email,
      tenantId: tenantUser.tenant.id,
      tenantName: tenantUser.tenant.name,
      createdAt: tenantUser.createdAt,
      updatedAt: tenantUser.updatedAt,
    };
  }
}
