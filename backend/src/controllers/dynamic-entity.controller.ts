import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { DynamicEntityService } from '../services/dynamic-entity.service';
import { MetadataService } from '../services/metadata.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { ThrottlerGuard } from '@nestjs/throttler';

@Controller(':entityType')
@UseGuards(JwtAuthGuard, RolesGuard, ThrottlerGuard)
export class DynamicEntityController {
  constructor(
    private readonly dynamicEntityService: DynamicEntityService,
    private readonly metadataService: MetadataService,
  ) {}

  @Post()
  @Throttle(50, 60) // 50 requests per minute
  @Roles('admin', 'user')
  async createEntity(
    @Param('entityType') entityType: string,
    @Body() data: any,
    @Request() req,
  ) {
    // SECURITY: Require JWT-based tenant context (no fallback to middleware)
    if (!req.user?.tenantId) {
      throw new Error('SECURITY ERROR: Missing tenant context in JWT');
    }
    const tenantId = req.user.tenantId;
    const userId = req.user.sub;
    
    // Validate entity type against tenant metadata
    const metadata = await this.metadataService.getEntityMetadata(tenantId, entityType);
    if (!metadata) {
      throw new Error(`Invalid entity type '${entityType}' for tenant ${tenantId}`);
    }
    
    return this.dynamicEntityService.createEntity(tenantId, entityType, data, userId);
  }

  @Post('bulk')
  @Throttle(20, 60) // 20 requests per minute for bulk operations
  @Roles('admin', 'user')
  async createEntities(
    @Param('entityType') entityType: string,
    @Body() records: any[],
    @Request() req,
  ) {
    // SECURITY: Require JWT-based tenant context
    if (!req.user?.tenantId) {
      throw new Error('SECURITY ERROR: Missing tenant context in JWT');
    }
    const tenantId = req.user.tenantId;
    const userId = req.user.sub;
    
    // Validate entity type
    const metadata = await this.metadataService.getEntityMetadata(tenantId, entityType);
    if (!metadata) {
      throw new Error(`Invalid entity type '${entityType}' for tenant ${tenantId}`);
    }
    
    return this.dynamicEntityService.createEntities(tenantId, entityType, records, userId);
  }

  @Get()
  @Throttle(100, 60) // 100 requests per minute for read operations
  @Roles('admin', 'user')
  async getEntities(
    @Param('entityType') entityType: string,
    @Query() filters: any,
    @Request() req,
  ) {
    // SECURITY: Require JWT-based tenant context
    if (!req.user?.tenantId) {
      throw new Error('SECURITY ERROR: Missing tenant context in JWT');
    }
    const tenantId = req.user.tenantId;
    
    // Validate entity type
    const metadata = await this.metadataService.getEntityMetadata(tenantId, entityType);
    if (!metadata) {
      throw new Error(`Invalid entity type '${entityType}' for tenant ${tenantId}`);
    }
    
    return this.dynamicEntityService.getEntities(tenantId, entityType, filters);
  }

  @Get(':id')
  @Throttle(100, 60) // 100 requests per minute
  @Roles('admin', 'user')
  async getEntityById(
    @Param('entityType') entityType: string,
    @Param('id') id: string,
    @Request() req,
  ) {
    // SECURITY: Require JWT-based tenant context
    if (!req.user?.tenantId) {
      throw new Error('SECURITY ERROR: Missing tenant context in JWT');
    }
    const tenantId = req.user.tenantId;
    
    // Validate entity type
    const metadata = await this.metadataService.getEntityMetadata(tenantId, entityType);
    if (!metadata) {
      throw new Error(`Invalid entity type '${entityType}' for tenant ${tenantId}`);
    }
    
    return this.dynamicEntityService.getEntityById(tenantId, entityType, id);
  }

  @Put(':id')
  @Roles('admin', 'user')
  async updateEntity(
    @Param('entityType') entityType: string,
    @Param('id') id: string,
    @Body() data: any,
    @Request() req,
  ) {
    const tenantId = req.user?.tenantId || req.tenantId;
    const userId = req.user?.sub;
    return this.dynamicEntityService.updateEntity(tenantId, entityType, id, data, userId);
  }

  @Delete(':id')
  @Roles('admin', 'user')
  async deleteEntity(
    @Param('entityType') entityType: string,
    @Param('id') id: string,
    @Request() req,
  ) {
    const tenantId = req.user?.tenantId || req.tenantId;
    const userId = req.user?.sub;
    await this.dynamicEntityService.deleteEntity(tenantId, entityType, id, userId);
    return { message: 'Entity deleted successfully' };
  }
}