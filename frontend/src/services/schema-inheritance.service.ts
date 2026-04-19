// File: frontend/src/services/schema-inheritance.service.ts
// Purpose: JSON Schema inheritance system for dynamic UI views
// Implements view inheritance similar to Odoo, allowing child views to extend parent schemas

export interface JsonSchema {
  type: 'object';
  properties: Record<string, any>;
  required?: string[];
  [key: string]: any;
}

export interface ViewDefinition {
  name: string;
  inherits?: string; // Parent view name
  schema: JsonSchema;
  ui?: Record<string, any>; // UI-specific configurations
}

/**
 * Schema Inheritance Service
 * Resolves view inheritance by merging parent schemas into child schemas
 */
export class SchemaInheritanceService {
  private viewCache = new Map<string, ViewDefinition>();

  /**
   * Register a view definition
   */
  registerView(view: ViewDefinition): void {
    this.viewCache.set(view.name, view);
  }

  /**
   * Resolve a view by applying inheritance
   * Returns the merged schema with all inherited properties
   */
  resolveView(viewName: string): ViewDefinition | null {
    const view = this.viewCache.get(viewName);
    if (!view) return null;

    if (!view.inherits) {
      // No inheritance, return as-is
      return { ...view };
    }

    const parentView = this.resolveView(view.inherits);
    if (!parentView) {
      throw new Error(`Parent view '${view.inherits}' not found for view '${viewName}'`);
    }

    // Merge schemas: child overrides parent
    const mergedSchema = this.mergeSchemas(parentView.schema, view.schema);

    // Merge UI configurations
    const mergedUi = { ...parentView.ui, ...view.ui };

    return {
      name: view.name,
      schema: mergedSchema,
      ui: mergedUi,
    };
  }

  /**
   * Merge two JSON schemas with inheritance
   * Child schema properties override parent properties
   */
  private mergeSchemas(parent: JsonSchema, child: JsonSchema): JsonSchema {
    const merged: JsonSchema = {
      type: 'object',
      properties: { ...parent.properties, ...child.properties },
      required: [...(parent.required || []), ...(child.required || [])],
    };

    // Merge other schema properties
    Object.keys(child).forEach(key => {
      if (key !== 'properties' && key !== 'required') {
        merged[key] = child[key];
      }
    });

    // Handle nested object properties recursively
    Object.keys(merged.properties).forEach(propKey => {
      const parentProp = parent.properties[propKey];
      const childProp = child.properties[propKey];

      if (parentProp && childProp &&
          parentProp.type === 'object' && childProp.type === 'object') {
        merged.properties[propKey] = this.mergeSchemas(parentProp, childProp);
      }
    });

    return merged;
  }

  /**
   * Get all views that inherit from a specific parent
   */
  getChildViews(parentName: string): ViewDefinition[] {
    const children: ViewDefinition[] = [];

    for (const view of this.viewCache.values()) {
      if (view.inherits === parentName) {
        children.push(view);
      }
    }

    return children;
  }

  /**
   * Get inheritance chain for a view
   */
  getInheritanceChain(viewName: string): string[] {
    const chain: string[] = [];
    let current = viewName;

    while (current) {
      chain.unshift(current);
      const view = this.viewCache.get(current);
      current = view?.inherits || '';
    }

    return chain;
  }
}

// Singleton instance
export const schemaInheritanceService = new SchemaInheritanceService();