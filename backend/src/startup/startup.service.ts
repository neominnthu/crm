import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tenant } from '../entities/tenant.entity';
import { MetadataEntity } from '../entities/metadata-entity.entity';
import { MetadataField } from '../entities/metadata-field.entity';

@Injectable()
export class StartupService {
  private readonly logger = new Logger(StartupService.name);

  constructor(
    @InjectRepository(Tenant)
    private readonly tenantRepo: Repository<Tenant>,
    @InjectRepository(MetadataEntity)
    private readonly metadataEntityRepo: Repository<MetadataEntity>,
    @InjectRepository(MetadataField)
    private readonly metadataFieldRepo: Repository<MetadataField>,
  ) {}

  /**
   * Initialize database with default data and setup
   */
  async initializeDatabase(): Promise<void> {
    this.logger.log('Initializing database...');

    try {
      // Ensure default tenant exists
      await this.ensureDefaultTenant();

      // Ensure default metadata entities exist
      await this.ensureDefaultMetadata();

      this.logger.log('Database initialization completed');
    } catch (error) {
      this.logger.error(`Database initialization failed: ${error.message}`);
      throw error;
    }
  }

  private async ensureDefaultTenant(): Promise<void> {
    const defaultTenant = await this.tenantRepo.findOne({
      where: { name: 'default' },
    });

    if (!defaultTenant) {
      this.logger.log('Creating default tenant...');
      const tenant = this.tenantRepo.create({
        name: 'default',
      });
      await this.tenantRepo.save(tenant);
      this.logger.log('Default tenant created');
    }
  }

  private async ensureDefaultMetadata(): Promise<void> {
    const defaultTenant = await this.tenantRepo.findOne({
      where: { name: 'default' },
    });

    if (!defaultTenant) {
      throw new Error('Default tenant not found');
    }

    // Check if contact entity exists
    const contactEntity = await this.metadataEntityRepo.findOne({
      where: { tenant_id: defaultTenant.id, name: 'contact' },
    });

    if (!contactEntity) {
      this.logger.log('Creating default contact entity metadata...');

      // Create contact entity
      const entity = this.metadataEntityRepo.create({
        tenant_id: defaultTenant.id,
        name: 'contact',
        description: 'Contact entity for CRM',
        is_custom: false,
      });
      const savedEntity = await this.metadataEntityRepo.save(entity);

      // Create default fields
      const fields = [
        {
          entity_id: savedEntity.id,
          name: 'first_name',
          type: 'string',
          required: true,
          display_order: 1,
        },
        {
          entity_id: savedEntity.id,
          name: 'last_name',
          type: 'string',
          required: true,
          display_order: 2,
        },
        {
          entity_id: savedEntity.id,
          name: 'email',
          type: 'string',
          required: false,
          display_order: 3,
        },
        {
          entity_id: savedEntity.id,
          name: 'phone',
          type: 'string',
          required: false,
          display_order: 4,
        },
        {
          entity_id: savedEntity.id,
          name: 'company',
          type: 'string',
          required: false,
          display_order: 5,
        },
      ];

      for (const fieldData of fields) {
        const field = this.metadataFieldRepo.create(fieldData);
        await this.metadataFieldRepo.save(field);
      }

      this.logger.log('Default contact entity metadata created');
    }
  }
}