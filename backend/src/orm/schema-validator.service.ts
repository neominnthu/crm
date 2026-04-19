import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { z, ZodSchema, ZodError } from 'zod';
import { EntityMetadata, FieldMetadata } from './metadata-registry.service';

export interface ValidationResult {
  isValid: boolean;
  data?: any;
  errors?: Record<string, string[]>;
}

@Injectable()
export class SchemaValidatorService {
  private readonly logger = new Logger(SchemaValidatorService.name);
  private schemaCache = new Map<string, ZodSchema>();

  /**
   * Build a Zod schema from entity metadata
   */
  buildZodSchema(metadata: EntityMetadata): ZodSchema {
    const fieldSignature = JSON.stringify(metadata.fields || []);
    const cacheKey = `${metadata.tenantId}:${metadata.name}:${metadata.id}:${fieldSignature}`;

    // Check cache
    if (this.schemaCache.has(cacheKey)) {
      return this.schemaCache.get(cacheKey);
    }

    const fieldSchemas: Record<string, ZodSchema> = {};

    for (const field of metadata.fields) {
      fieldSchemas[field.name] = this.buildFieldSchema(field);
    }

    const schema = z.object(fieldSchemas);
    this.schemaCache.set(cacheKey, schema);

    return schema;
  }

  /**
   * Build Zod schema for a single field
   */
  private buildFieldSchema(field: FieldMetadata): ZodSchema {
    let schema: ZodSchema;

    switch (field.type) {
      case 'string':
        schema = this.buildStringSchema(field);
        break;
      case 'number':
        schema = this.buildNumberSchema(field);
        break;
      case 'boolean':
        schema = z.boolean();
        break;
      case 'date':
        schema = z.string().datetime().or(z.date());
        break;
      case 'enum':
        schema = this.buildEnumSchema(field);
        break;
      case 'relation':
        schema = z.string().uuid();
        break;
      case 'jsonb':
        schema = z.record(z.any());
        break;
      default:
        schema = z.any();
    }

    // Apply optional/required modifier
    if (!field.required) {
      schema = schema.optional();
    }

    // Apply default value if specified
    if (field.defaultValue !== undefined && field.defaultValue !== null) {
      schema = schema.default(field.defaultValue);
    }

    return schema;
  }

  /**
   * Build string field schema with validation rules
   */
  private buildStringSchema(field: FieldMetadata): ZodSchema {
    let schema = z.string();

    const rules = field.validationRules || {};

    // Length constraints
    if (rules.min_length) {
      schema = (schema as any).min(rules.min_length);
    }
    if (rules.max_length) {
      schema = (schema as any).max(rules.max_length);
    }

    // Email validation
    if (field.name.toLowerCase().includes('email')) {
      schema = (schema as any).email();
    }

    // URL validation
    if (field.name.toLowerCase().includes('url')) {
      schema = (schema as any).url();
    }

    // Pattern matching
    if (rules.pattern) {
      schema = (schema as any).regex(new RegExp(rules.pattern));
    }

    return schema;
  }

  /**
   * Build number field schema with validation rules
   */
  private buildNumberSchema(field: FieldMetadata): ZodSchema {
    let schema = z.number();

    const rules = field.validationRules || {};

    // Min/Max constraints
    if (rules.min !== undefined) {
      schema = (schema as any).min(rules.min);
    }
    if (rules.max !== undefined) {
      schema = (schema as any).max(rules.max);
    }

    // Step/precision
    if (rules.step) {
      schema = (schema as any).step(rules.step);
    }

    return schema;
  }

  /**
   * Build enum field schema
   */
  private buildEnumSchema(field: FieldMetadata): ZodSchema {
    const values = field.enumValues || field.validationRules?.values || [];
    if (values.length === 0) {
      return z.string();
    }
    return z.enum(values as [string, ...string[]]);
  }

  /**
   * Validate data against entity metadata
   */
  validate(metadata: EntityMetadata, data: any): ValidationResult {
    const schema = this.buildZodSchema(metadata);

    try {
      const result = schema.parse(data);
      return { isValid: true, data: result };
    } catch (error) {
      if (error instanceof ZodError) {
        const errors: Record<string, string[]> = {};
        for (const issue of error.issues) {
          const path = issue.path.join('.');
          if (!errors[path]) {
            errors[path] = [];
          }
          errors[path].push(issue.message);
        }
        return { isValid: false, errors };
      }
      throw error;
    }
  }

  /**
   * Validate and throw on error
   */
  validateOrThrow(metadata: EntityMetadata, data: any): any {
    const result = this.validate(metadata, data);
    if (!result.isValid) {
      const errorMessage = Object.entries(result.errors || {})
        .map(([field, messages]) => `${field}: ${messages.join(', ')}`)
        .join('; ');
      throw new BadRequestException(`Validation failed: ${errorMessage}`);
    }
    return result.data;
  }

  /**
   * Partial validation (for PATCH requests)
   */
  validatePartial(metadata: EntityMetadata, data: any): ValidationResult {
    const schema = this.buildZodSchema(metadata);
    const partialSchema = (schema as z.ZodObject<any>).partial();

    try {
      const result = partialSchema.parse(data);
      return { isValid: true, data: result };
    } catch (error) {
      if (error instanceof ZodError) {
        const errors: Record<string, string[]> = {};
        for (const issue of error.issues) {
          const path = issue.path.join('.');
          if (!errors[path]) {
            errors[path] = [];
          }
          errors[path].push(issue.message);
        }
        return { isValid: false, errors };
      }
      throw error;
    }
  }

  /**
   * Validate specific field
   */
  validateField(field: FieldMetadata, value: any): ValidationResult {
    const schema = this.buildFieldSchema(field);

    try {
      const result = schema.parse(value);
      return { isValid: true, data: result };
    } catch (error) {
      if (error instanceof ZodError) {
        const errors: Record<string, string[]> = {};
        for (const issue of error.issues) {
          errors[field.name] = [issue.message];
        }
        return { isValid: false, errors };
      }
      throw error;
    }
  }

  /**
   * Clear schema cache
   */
  invalidateCache(tenantId: string, entityName: string): void {
    const prefix = `${tenantId}:${entityName}:`;
    for (const key of Array.from(this.schemaCache.keys())) {
      if (key.startsWith(prefix)) {
        this.schemaCache.delete(key);
        this.logger.debug(`Invalidated schema cache for ${key}`);
      }
    }
  }

  /**
   * Clear all cache
   */
  clearAllCache(): void {
    this.schemaCache.clear();
    this.logger.debug('Cleared all schema cache');
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.schemaCache.size,
      keys: Array.from(this.schemaCache.keys()),
    };
  }
}
