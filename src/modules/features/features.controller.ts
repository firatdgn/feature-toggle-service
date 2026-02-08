import { Controller, Get, Query } from '@nestjs/common';
import { FeaturesService } from './features.service';
import { PaginationQueryDto } from '../../shared/dto/pagination-query.dto';
import { GetFeaturesQueryDto } from './dto/get-features-query.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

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

  @Get()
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
}
