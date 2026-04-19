import { Injectable, Logger } from '@nestjs/common';
import { EntityMetadata, FieldMetadata } from './metadata-registry.service';

/**
 * DynamicOrmBuilderService generates TypeORM entity classes at runtime
 * 
 * This service takes metadata definitions and creates entity classes
 * that can be used with TypeORM for dynamic CRUD operations.
 * 
 * The generated entities use a JSONB column for custom fields,
 * allowing true dynamic schema without database migrations.
 */
@Injectable()
export class DynamicOrmBuilderService {
  private readonly logger = new Logger(DynamicOrmBuilderService.name);
  private generatedEntities = new Map<string, any>();

  /**
   * Build a dynamic entity class from metadata
   * 
   * @param metadata - The entity metadata definition
   * @returns A TypeORM-compatible entity class
   */
  buildEntity(metadata: EntityMetadata): any {
    const fieldSignature = JSON.stringify(metadata.fields || []);
    const cacheKey = `${metadata.tenantId}:${metadata.name}:${metadata.id}:${fieldSignature}`;

    // Check if already generated
    if (this.generatedEntities.has(cacheKey)) {
      this.logger.debug(`Returning cached entity for ${cacheKey}`);
      return this.generatedEntities.get(cacheKey);
    }

    // Generate class name from entity name (PascalCase)
    const className = this.toPascalCase(metadata.name);

    // Build class dynamically
    const EntityClass = class {
      id: string;
      tenant_id: string;
      entity_type: string;
      data: Record<string, any>;
      created_at: Date;
      updated_at: Date;

      constructor(data: any = {}) {
        this.id = data.id;
        this.tenant_id = data.tenant_id;
        this.entity_type = metadata.name;
        this.data = data.data || {};
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
      }

      /**
       * Get a field value, checking both standard columns and JSONB data
       */
      getFieldValue(fieldName: string): any {
        const field = metadata.fields.find((f) => f.name === fieldName);
        if (!field) {
          return undefined;
        }

        // Standard columns
        if (['id', 'tenant_id', 'entity_type', 'created_at', 'updated_at'].includes(fieldName)) {
          return this[fieldName];
        }

        // Custom fields in JSONB
        return this.data[fieldName];
      }

      /**
       * Set a field value
       */
      setFieldValue(fieldName: string, value: any): void {
        const field = metadata.fields.find((f) => f.name === fieldName);
        if (!field) {
          // Silently ignore unknown fields (prevent errors)
          return;
        }

        // Standard columns
        if (['id', 'tenant_id', 'entity_type', 'created_at', 'updated_at'].includes(fieldName)) {
          this[fieldName] = value;
        } else {
          // Custom fields in JSONB
          this.data[fieldName] = value;
        }
      }

      /**
       * Get all field values as a flat object
       */
      toFieldMap(): Record<string, any> {
        const fieldMap: Record<string, any> = {
          id: this.id,
          tenant_id: this.tenant_id,
          entity_type: this.entity_type,
          created_at: this.created_at,
          updated_at: this.updated_at,
        };

        // Add custom fields from data
        for (const field of metadata.fields) {
          if (!['id', 'tenant_id', 'entity_type', 'created_at', 'updated_at'].includes(field.name)) {
            fieldMap[field.name] = this.data[field.name];
          }
        }

        return fieldMap;
      }

      /**
       * Export entity as plain object
       */
      toObject(): Record<string, any> {
        return {
          id: this.id,
          tenant_id: this.tenant_id,
          entity_type: this.entity_type,
          data: this.data,
          created_at: this.created_at,
          updated_at: this.updated_at,
        };
      }
    };

    // Set class name for debugging
    Object.defineProperty(EntityClass, 'name', { value: className });

    // Store metadata on the class
    (EntityClass as any).__metadata = metadata;
    (EntityClass as any).__cacheKey = cacheKey;

    this.logger.debug(`Generated entity class: ${className}`);

    // Cache the generated class
    this.generatedEntities.set(cacheKey, EntityClass);

    return EntityClass;
  }

  /**
   * Build a DTO class for entity input validation
   */
  buildCreateDto(metadata: EntityMetadata): any {
    const className = `Create${this.toPascalCase(metadata.name)}Dto`;
    const DtoClass = class {
      constructor(data: any = {}) {
        for (const field of metadata.fields) {
          if (field.required && !(field.name in data)) {
            throw new Error(`Required field ${field.name} is missing`);
          }
          this[field.name] = data[field.name];
        }
      }
    };

    Object.defineProperty(DtoClass, 'name', { value: className });
    (DtoClass as any).__metadata = metadata;

    return DtoClass;
  }

  /**
   * Build an update DTO class (all fields optional)
   */
  buildUpdateDto(metadata: EntityMetadata): any {
    const className = `Update${this.toPascalCase(metadata.name)}Dto`;
    const DtoClass = class {
      constructor(data: any = {}) {
        for (const field of metadata.fields) {
          this[field.name] = data[field.name];
        }
      }
    };

    Object.defineProperty(DtoClass, 'name', { value: className });
    (DtoClass as any).__metadata = metadata;

    return DtoClass;
  }

  /**
   * Get all generated entities
   */
  getGeneratedEntities(): Map<string, any> {
    return new Map(this.generatedEntities);
  }

  /**
   * Clear generated entity cache
   */
  clearCache(tenantId?: string, entityName?: string): void {
    if (tenantId && entityName) {
      const cacheKey = `${tenantId}:${entityName}`;
      this.generatedEntities.delete(cacheKey);
      this.logger.debug(`Cleared cache for ${cacheKey}`);
    } else if (tenantId) {
      for (const key of this.generatedEntities.keys()) {
        if (key.startsWith(`${tenantId}:`)) {
          this.generatedEntities.delete(key);
        }
      }
      this.logger.debug(`Cleared all cache for tenant ${tenantId}`);
    } else {
      this.generatedEntities.clear();
      this.logger.debug('Cleared all entity cache');
    }
  }

  /**
   * Convert string to PascalCase
   */
  private toPascalCase(str: string): string {
    return str
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join('');
  }

  /**
   * Build a query builder for an entity
   */
  buildQuery(metadata: EntityMetadata): QueryBuilderConfig {
    return {
      entityType: metadata.name,
      tenantId: metadata.tenantId,
      fields: metadata.fields,
      relationships: metadata.relationships,
    };
  }

  /**
   * Generate SQL WHERE clause for JSONB filtering
   */
  generateJsonbFilter(
    field: FieldMetadata,
    operator: string,
    value: any,
  ): { sql: string; params: any[] } {
    const params: any[] = [value];

    // Build appropriate SQL based on field type and operator
    switch (operator) {
      case 'eq':
        return {
          sql: `data->>'${field.name}' = $1`,
          params,
        };
      case 'ne':
        return {
          sql: `data->>'${field.name}' != $1`,
          params,
        };
      case 'gt':
        return {
          sql: `(data->>'${field.name}')::numeric > $1::numeric`,
          params,
        };
      case 'gte':
        return {
          sql: `(data->>'${field.name}')::numeric >= $1::numeric`,
          params,
        };
      case 'lt':
        return {
          sql: `(data->>'${field.name}')::numeric < $1::numeric`,
          params,
        };
      case 'lte':
        return {
          sql: `(data->>'${field.name}')::numeric <= $1::numeric`,
          params,
        };
      case 'like':
        return {
          sql: `data->>'${field.name}' LIKE $1`,
          params: [`%${value}%`],
        };
      case 'in': {
        const placeholders = value
          .map((_, i) => `$${i + 1}`)
          .join(',');
        return {
          sql: `data->>'${field.name}' IN (${placeholders})`,
          params: value,
        };
      }
      default:
        return {
          sql: `data->>'${field.name}' = $1`,
          params,
        };
    }
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.generatedEntities.size,
      keys: Array.from(this.generatedEntities.keys()),
    };
  }
}

export interface QueryBuilderConfig {
  entityType: string;
  tenantId: string;
  fields: FieldMetadata[];
  relationships: any[];
}
