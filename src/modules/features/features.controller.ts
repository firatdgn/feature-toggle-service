import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseInterceptors,
} from '@nestjs/common';
import { FeaturesService } from './features.service';
import { PaginationQueryDto } from '../../shared/dto/pagination-query.dto';
import { GetFeaturesQueryDto } from './dto/get-features-query.dto';
import { UpsertFeatureFlagDto } from './dto/upsert-feature-flag.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';
import { FeatureFlagAuditInterceptor } from './interceptors/feature-flag-audit.interceptor';

interface AuthenticatedUser {
  id: string;
  email: string;
  isAdmin: boolean;
  tenantId?: string;
}

@ApiBearerAuth('jwt-auth')
@Controller('features')
export class FeaturesController {
  constructor(private readonly featuresService: FeaturesService) { }

  @Get('feature-flags')
  getFeatureFlags(
    @Query() query: GetFeaturesQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const tenantId = user.isAdmin ? query.tenantId : user.tenantId;
    return this.featuresService.getFeatureFlags(
      query.page,
      query.limit,
      tenantId,
      query.env,
    );
  }

  @Get('audit-logs')
  getAuditLogs(
    @Query() query: PaginationQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const tenantId = user.isAdmin ? undefined : user.tenantId;
    return this.featuresService.getAuditLogs(query.page, query.limit, tenantId);
  }

  @Post('feature-flag')
  @UseInterceptors(FeatureFlagAuditInterceptor)
  upsertFeatureFlag(
    @Body() dto: UpsertFeatureFlagDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    // Tenant users can only manage their own tenant's flags
    let tenantId: string;
    if (user.isAdmin) {
      tenantId = dto.tenantId;
    } else {
      if (!user.tenantId) {
        throw new ForbiddenException('Tenant user must have a tenant ID');
      }
      tenantId = user.tenantId;
    }

    return this.featuresService.upsertFeatureFlag({ ...dto, tenantId });
  }

  @Delete('feature-flag/:id')
  @UseInterceptors(FeatureFlagAuditInterceptor)
  deleteFeatureFlag(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    // Admin can delete any flag, tenant users can only delete their own
    const tenantId = user.isAdmin ? undefined : user.tenantId;
    return this.featuresService.deleteFeatureFlag(id, tenantId);
  }
}
