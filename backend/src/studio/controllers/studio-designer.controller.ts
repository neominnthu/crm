// File: backend/src/studio/controllers/studio-designer.controller.ts
// Purpose: REST API for Entity Schema Design
//
// Endpoints:
// - POST /studio/entities - Create new entity
// - GET /studio/entities - List all entities
// - GET /studio/entities/:type - Get entity details
// - PUT /studio/entities/:type - Update entity
// - DELETE /studio/entities/:type - Delete entity
// - POST /studio/entities/:type/fields - Add field
// - GET /studio/entities/:type/fields - List fields
// - PUT /studio/entities/:type/fields/:fieldName - Update field
// - DELETE /studio/entities/:type/fields/:fieldName - Delete field
// - POST /studio/relationships - Create relationship

import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
  Request,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RolesGuard } from '../../auth/roles.guard';
import { Roles } from '../../auth/roles.decorator';
import { StudioDesignerService } from '../services/studio-designer.service';
import {
  CreateEntitySchemaDto,
  UpdateEntitySchemaDto,
  CreateFieldDto,
  UpdateFieldDto,
  RelationshipDefinitionDto,
} from '../dtos/entity-schema.dto';

@Controller('studio')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin') // Studio is admin-only
export class StudioDesignerController {
  constructor(private readonly designerService: StudioDesignerService) {}

  // Entity Management

  @Post('entities')
  @HttpCode(HttpStatus.CREATED)
  async createEntity(
    @Body() dto: CreateEntitySchemaDto,
    @Request() req,
  ) {
    const tenantId = req.user?.tenantId || req.tenantId;
    return this.designerService.createEntitySchema(tenantId, dto);
  }

  @Get('entities')
  async listEntities(@Request() req) {
    const tenantId = req.user?.tenantId || req.tenantId;
    return this.designerService.listEntitySchemas(tenantId);
  }

  @Get('entities/:entityType')
  async getEntity(
    @Param('entityType') entityType: string,
    @Request() req,
  ) {
    const tenantId = req.user?.tenantId || req.tenantId;
    return this.designerService.getEntitySchema(tenantId, entityType);
  }

  @Put('entities/:entityType')
  async updateEntity(
    @Param('entityType') entityType: string,
    @Body() dto: UpdateEntitySchemaDto,
    @Request() req,
  ) {
    const tenantId = req.user?.tenantId || req.tenantId;
    return this.designerService.updateEntitySchema(tenantId, entityType, dto);
  }

  @Delete('entities/:entityType')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteEntity(
    @Param('entityType') entityType: string,
    @Request() req,
  ) {
    const tenantId = req.user?.tenantId || req.tenantId;
    await this.designerService.deleteEntitySchema(tenantId, entityType);
  }

  // Field Management

  @Post('entities/:entityType/fields')
  @HttpCode(HttpStatus.CREATED)
  async addField(
    @Param('entityType') entityType: string,
    @Body() dto: CreateFieldDto,
    @Request() req,
  ) {
    const tenantId = req.user?.tenantId || req.tenantId;
    return this.designerService.addField(tenantId, entityType, dto);
  }

  @Get('entities/:entityType/fields')
  async getFields(
    @Param('entityType') entityType: string,
    @Request() req,
  ) {
    const tenantId = req.user?.tenantId || req.tenantId;
    const entity = await this.designerService.getEntitySchema(tenantId, entityType);
    return entity.fields || [];
  }

  @Put('entities/:entityType/fields/:fieldName')
  async updateField(
    @Param('entityType') entityType: string,
    @Param('fieldName') fieldName: string,
    @Body() dto: UpdateFieldDto,
    @Request() req,
  ) {
    const tenantId = req.user?.tenantId || req.tenantId;
    return this.designerService.updateField(tenantId, entityType, fieldName, dto);
  }

  @Delete('entities/:entityType/fields/:fieldName')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteField(
    @Param('entityType') entityType: string,
    @Param('fieldName') fieldName: string,
    @Request() req,
  ) {
    const tenantId = req.user?.tenantId || req.tenantId;
    await this.designerService.removeField(tenantId, entityType, fieldName);
  }

  // Relationship Management

  @Post('relationships')
  @HttpCode(HttpStatus.CREATED)
  async createRelationship(
    @Body() dto: RelationshipDefinitionDto,
    @Request() req,
  ) {
    const tenantId = req.user?.tenantId || req.tenantId;
    return this.designerService.createRelationship(tenantId, dto);
  }
}