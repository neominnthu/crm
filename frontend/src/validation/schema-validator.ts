import { z, ZodError } from 'zod';
import { EntityMetadata, FieldMetadata } from '../components/SchemaFormRenderer';

export interface ValidationErrors {
  [fieldName: string]: string;
}

export class FormSchemaValidator {
  /**
   * Build Zod schema from metadata
   */
  static buildSchema(metadata: EntityMetadata): z.ZodObject<any> {
    const shapeRecord: Record<string, z.ZodTypeAny> = {};

    for (const field of metadata.fields) {
      shapeRecord[field.name] = this.buildFieldSchema(field);
    }

    return z.object(shapeRecord);
  }

  /**
   * Build individual field schema based on type
   */
  private static buildFieldSchema(field: FieldMetadata): z.ZodTypeAny {
    const { type, required, validationRules } = field;
    let schema: z.ZodTypeAny;
    const fieldType = type as string;

    if (fieldType === 'string' || fieldType === 'text') {
      schema = z.string();
      if (validationRules?.min_length) {
        schema = (schema as z.ZodString).min(validationRules.min_length, `Minimum ${validationRules.min_length} characters`);
      }
      if (validationRules?.max_length) {
        schema = (schema as z.ZodString).max(validationRules.max_length, `Maximum ${validationRules.max_length} characters`);
      }
    } else if (fieldType === 'email') {
      schema = z.string().email('Invalid email address');
    } else if (fieldType === 'phone') {
      schema = z.string().regex(/^\+?[\d\s\-()]+$/, 'Invalid phone number');
    } else if (fieldType === 'url') {
      schema = z.string().url('Invalid URL');
    } else if (fieldType === 'number' || fieldType === 'integer' || fieldType === 'decimal') {
      schema = z.number();
      if (validationRules?.min !== undefined) {
        schema = (schema as z.ZodNumber).min(validationRules.min);
      }
      if (validationRules?.max !== undefined) {
        schema = (schema as z.ZodNumber).max(validationRules.max);
      }
    } else if (fieldType === 'boolean') {
      schema = z.boolean();
    } else if (fieldType === 'date' || fieldType === 'time' || fieldType === 'datetime' || fieldType === 'timestamp') {
      schema = z.union([z.date(), z.string().datetime().optional()]).optional();
    } else if (fieldType === 'enum' || fieldType === 'select') {
      schema = z.enum(field.enumValues as [string, ...string[]]);
    } else if (fieldType === 'relation') {
      schema = z.string().min(1, 'Please select a related record').optional();
    } else if (fieldType === 'file') {
      schema = z.object({
        name: z.string(),
        type: z.string(),
        size: z.number(),
        lastModified: z.number(),
      }).optional();
    } else if (fieldType === 'jsonb') {
      schema = z.record(z.any()).optional();
    } else if (fieldType === 'array') {
      schema = z.array(z.any()).optional();
    } else if (fieldType === 'rich_text' || fieldType === 'markdown') {
      schema = z.string().optional();
    } else {
      schema = z.any().optional();
    }

    // Apply required/optional
    if (required) {
      schema = schema.refine((val) => val !== null && val !== undefined && val !== '', {
        message: `${field.name} is required`,
      });
    } else {
      if (schema instanceof z.ZodOptional || schema.isOptional?.()) {
        // Already optional
      } else {
        schema = schema.optional();
      }
    }

    return schema;
  }

  /**
   * Validate entire form data
   */
  static async validateForm(
    data: Record<string, any>,
    schema: z.ZodObject<any>
  ): Promise<{ valid: boolean; errors: ValidationErrors }> {
    try {
      await schema.parseAsync(data);
      return { valid: true, errors: {} };
    } catch (error) {
      if (error instanceof ZodError) {
        const errors: ValidationErrors = {};
        error.errors.forEach((err) => {
          const path = err.path.join('.');
          errors[path] = err.message;
        });
        return { valid: false, errors };
      }
      return {
        valid: false,
        errors: { general: 'Validation failed' },
      };
    }
  }

  /**
   * Validate single field
   */
  static async validateField(
    fieldName: string,
    value: any,
    fieldSchema: z.ZodTypeAny
  ): Promise<{ valid: boolean; error?: string }> {
    try {
      await fieldSchema.parseAsync(value);
      return { valid: true };
    } catch (error) {
      if (error instanceof ZodError) {
        return {
          valid: false,
          error: error.errors[0]?.message || `Validation failed for field ${fieldName}`,
        };
      }
      return {
        valid: false,
        error: `Validation failed for field ${fieldName}`,
      };
    }
  }
}
