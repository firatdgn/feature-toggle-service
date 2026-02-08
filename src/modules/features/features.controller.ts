import { Controller, Get, Query } from '@nestjs/common';
import { FeaturesService } from './features.service';
import { PaginationQueryDto } from '../../shared/dto/pagination-query.dto';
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

  @Get('audit-logs')
  getAuditLogs(
    @Query() query: PaginationQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const tenantId = user.isAdmin ? undefined : user.tenantId;
    return this.featuresService.getAuditLogs(query.page, query.limit, tenantId);
  }
}
