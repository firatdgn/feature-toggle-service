import {
  Body,
  Controller,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { SignInDto } from './dto/signIn.dto';
import { RegisterAdminDto } from './dto/register-admin.dto';
import { RegisterTenantUserDto } from './dto/register-tenant-user.dto';
import { Public } from 'src/shared/decorators/public.decorator';
import { AdminGuard } from './guards/admin.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import type { AuthenticatedUser } from 'src/shared/interfaces/authenticated-user.interface';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('/admin/login')
  signInAdminUser(@Body() signInDto: SignInDto) {
    return this.authService.signInAdminUser(signInDto.email, signInDto.password);
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('/login')
  signInTenantUser(@Body() signInDto: SignInDto) {
    return this.authService.signInTenantUser(signInDto.email, signInDto.password);
  }

  @ApiBearerAuth('jwt-auth')
  @UseGuards(AdminGuard)
  @HttpCode(HttpStatus.CREATED)
  @Post('/admin/register')
  registerAdminUser(@Body() dto: RegisterAdminDto) {
    return this.authService.registerAdminUser(dto);
  }

  @ApiBearerAuth('jwt-auth')
  @HttpCode(HttpStatus.CREATED)
  @Post('/register')
  registerTenantUser(
    @Body() dto: RegisterTenantUserDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    let tenantId: string;

    if (user.isAdmin) {
      // Admin must provide tenantId in request body
      if (!dto.tenantId) {
        throw new ForbiddenException('Admin must provide tenantId');
      }
      tenantId = dto.tenantId;
    } else {
      // Tenant user uses their own tenantId from JWT
      if (!user.tenantId) {
        throw new ForbiddenException('Tenant user must have a tenant ID');
      }
      tenantId = user.tenantId;
    }

    return this.authService.registerTenantUser(dto, tenantId);
  }
}
