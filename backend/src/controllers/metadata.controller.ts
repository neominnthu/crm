import { Controller, Get, Post, Body, Param, UseGuards, Request, NotFoundException } from '@nestjs/common';
import { MetadataService } from '../services/metadata.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MetadataEntity } from '../entities/metadata-entity.entity';
import { MetadataField } from '../entities/metadata-field.entity';
import { MetadataRelationship } from '../entities/metadata-relationship.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CreateEntityDto } from '../dtos/create-entity.dto';
import { CreateFieldDto } from '../dtos/create-field.dto';
import { CreateRelationshipDto } from '../dtos/create-relationship.dto';

@Controller('metadata')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MetadataController {
  constructor(
    private readonly metadataService: MetadataService,
    @InjectRepository(MetadataEntity)
    private readonly metadataEntityRepo: Repository<MetadataEntity>,
    @InjectRepository(MetadataField)
    private readonly metadataFieldRepo: Repository<MetadataField>,
    @InjectRepository(MetadataRelationship)
    private readonly metadataRelationshipRepo: Repository<MetadataRelationship>,
  ) {}

  @Get('entities')
  @Roles('admin', 'user')
  async getEntities(@Request() req) {
    const tenantId = req.user?.tenantId || req.tenantId;
    return this.metadataService.loadMetadataForTenant(tenantId);
  }

  @Get('entities/:entityIdentifier')
  @Roles('admin', 'user')
  async getEntity(
    @Param('entityIdentifier') entityIdentifier: string,
    @Request() req,
  ) {
    const tenantId = req.user?.tenantId || req.tenantId;
    const metadata = await this.metadataService.getEntityMetadata(tenantId, entityIdentifier);
    if (!metadata) {
      throw new NotFoundException(`Entity metadata '${entityIdentifier}' not found for tenant ${tenantId}`);
    }
    return metadata;
  }

  @Post('entities')
  @Roles('admin')
  async createEntity(@Body() data: CreateEntityDto, @Request() req) {
    const tenantId = req.user?.tenantId || req.tenantId;
    const entity = this.metadataEntityRepo.create({
      tenant_id: tenantId,
      name: data.name,
      description: data.description,
    });
    const saved = await this.metadataEntityRepo.save(entity);
    await this.metadataService.invalidateCache(tenantId);
    return saved;
  }

  @Post('entities/:entityId/fields')
  @Roles('admin')
  async createField(
    @Param('entityId') entityId: string,
    @Body() data: CreateFieldDto,
    @Request() req,
  ) {
    const tenantId = req.user?.tenantId || req.tenantId;
    const metadataEntity = await this.metadataEntityRepo.findOne({
      where: { id: entityId, tenant_id: tenantId },
    });

    if (!metadataEntity) {
      throw new NotFoundException(`Metadata entity ${entityId} not found for tenant ${tenantId}`);
    }

    const field = this.metadataFieldRepo.create({
      entity_id: entityId,
      name: data.name,
      type: data.type,
      required: data.required || false,
      default_value: data.defaultValue,
      validation_rules: data.validationRules,
      display_order: data.displayOrder || 0,
    });
    const saved = await this.metadataFieldRepo.save(field);
    await this.metadataService.invalidateCache(tenantId);
    return saved;
  }

  @Post('relationships')
  @Roles('admin')
  async createRelationship(
    @Body() data: CreateRelationshipDto,
    @Request() req,
  ) {
    const tenantId = req.user?.tenantId || req.tenantId;
    const fromEntity = await this.metadataEntityRepo.findOne({
      where: { id: data.fromEntityId, tenant_id: tenantId },
    });
    const toEntity = await this.metadataEntityRepo.findOne({
      where: { id: data.toEntityId, tenant_id: tenantId },
    });

    if (!fromEntity || !toEntity) {
      throw new NotFoundException('One or both metadata entities specified for the relationship were not found');
    }

    const relationship = this.metadataRelationshipRepo.create({
      tenant_id: tenantId,
      from_entity_id: data.fromEntityId,
      to_entity_id: data.toEntityId,
      relationship_type: data.relationshipType,
      foreign_key_name: data.foreignKeyName,
    });
    const saved = await this.metadataRelationshipRepo.save(relationship);
    await this.metadataService.invalidateCache(tenantId);
    return saved;
  }
}