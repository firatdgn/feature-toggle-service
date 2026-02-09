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
  UseInterceptors,
} from '@nestjs/common';
import { FeaturesService } from './services/features.service';
import { FeatureFlagsService } from './services/feature-flags.service';
import { PaginationQueryDto } from '../../shared/dto/pagination-query.dto';
import { GetFeaturesQueryDto } from './dto/get-features-query.dto';
import { UpsertFeatureFlagDto } from './dto/upsert-feature-flag.dto';
import { CreateFeatureDto } from './dto/create-feature.dto';
import { UpdateFeatureDto } from './dto/update-feature.dto';
import { PromoteFeatureFlagsDto } from './dto/promote-feature-flags.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';
import { FeatureFlagAuditInterceptor } from './interceptors/feature-flag-audit.interceptor';
import { PromotionAuditInterceptor } from './interceptors/promotion-audit.interceptor';
import { AdminGuard } from '../auth/guards/admin.guard';
import type { AuthenticatedUser } from 'src/shared/interfaces/authenticated-user.interface';

@ApiBearerAuth('jwt-auth')
@Controller('features')
export class FeaturesController {
  constructor(
    private readonly featuresService: FeaturesService,
    private readonly featureFlagsService: FeatureFlagsService,
  ) { }

  @Get('feature-flags')
  getFeatureFlags(
    @Query() query: GetFeaturesQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const tenantId = user.isAdmin ? query.tenantId : user.tenantId;
    return this.featureFlagsService.getFeatureFlags(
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
    return this.featureFlagsService.getAuditLogs(query.page, query.limit, tenantId);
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

    return this.featureFlagsService.upsertFeatureFlagWithBefore({ ...dto, tenantId });
  }

  @Delete('feature-flag/:id')
  @UseInterceptors(FeatureFlagAuditInterceptor)
  deleteFeatureFlag(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    // Admin can delete any flag, tenant users can only delete their own
    const tenantId = user.isAdmin ? undefined : user.tenantId;
    return this.featureFlagsService.deleteFeatureFlag(id, tenantId);
  }

  @Post('promote')
  @UseInterceptors(PromotionAuditInterceptor)
  promoteFeatureFlags(
    @Body() dto: PromoteFeatureFlagsDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    // Determine tenantId
    let tenantId: string;
    if (user.isAdmin) {
      if (!dto.tenantId) {
        throw new ForbiddenException('Admin must provide tenantId');
      }
      tenantId = dto.tenantId;
    } else {
      if (!user.tenantId) {
        throw new ForbiddenException('Tenant user must have a tenant ID');
      }
      tenantId = user.tenantId;
    }

    return this.featureFlagsService.promoteFeatureFlags(dto, tenantId);
  }

  // Feature CRUD endpoints

  @Get()
  getFeatures(@Query() query: PaginationQueryDto) {
    return this.featuresService.getFeatures(query.page, query.limit);
  }

  @Get(':id')
  getFeatureById(@Param('id', ParseUUIDPipe) id: string) {
    return this.featuresService.getFeatureById(id);
  }

  @Post()
  @UseGuards(AdminGuard)
  createFeature(@Body() dto: CreateFeatureDto) {
    return this.featuresService.createFeature(dto);
  }

  @Patch(':id')
  @UseGuards(AdminGuard)
  updateFeature(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFeatureDto,
  ) {
    return this.featuresService.updateFeature(id, dto);
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  deleteFeature(@Param('id', ParseUUIDPipe) id: string) {
    return this.featuresService.deleteFeature(id);
  }
}
