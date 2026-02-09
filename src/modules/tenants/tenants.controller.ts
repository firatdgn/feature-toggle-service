import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { TenantsService } from './tenants.service';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { PaginationQueryDto } from '../../shared/dto/pagination-query.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AdminGuard } from '../auth/guards/admin.guard';
import type { AuthenticatedUser } from 'src/shared/interfaces/authenticated-user.interface';

@ApiBearerAuth('jwt-auth')
@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) { }

  @Get()
  getTenants(
    @Query() query: PaginationQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    // Admin sees all tenants, tenant user sees only their own
    if (!user.isAdmin) {
      if (!user.tenantId) {
        throw new ForbiddenException('Tenant user must have a tenant ID');
      }
      return this.tenantsService.getTenantById(user.tenantId);
    }
    return this.tenantsService.getTenants(query.page, query.limit);
  }

  @Get(':id')
  getTenantById(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    // Tenant users can only view their own tenant
    if (!user.isAdmin && user.tenantId !== id) {
      throw new ForbiddenException('You can only view your own tenant');
    }
    return this.tenantsService.getTenantById(id);
  }

  @Post()
  @UseGuards(AdminGuard)
  createTenant(@Body() dto: CreateTenantDto) {
    return this.tenantsService.createTenant(dto);
  }

  @Patch(':id')
  @UseGuards(AdminGuard)
  updateTenant(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTenantDto,
  ) {
    return this.tenantsService.updateTenant(id, dto);
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  deleteTenant(@Param('id', ParseUUIDPipe) id: string) {
    return this.tenantsService.deleteTenant(id);
  }
}
