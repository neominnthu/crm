import { useState, useEffect } from 'react';
import { EntityMetadata } from '../components/SchemaFormRenderer';
import { metadata } from '../services/api';
import { schemaCache } from '../utils/schema-cache';
import { SchemaInheritanceService, ViewDefinition } from '../services/schema-inheritance.service';

interface UseFormSchemaReturn {
  metadata: EntityMetadata | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const schemaInheritance = new SchemaInheritanceService();

export const useFormSchema = (entityType: string, viewName?: string): UseFormSchemaReturn => {
  const [data, setData] = useState<EntityMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cacheKey = `schema:${entityType}:${viewName || 'default'}`;

  const fetchSchema = async () => {
    try {
      setLoading(true);
      setError(null);

      // Check cache first
      const cached = await schemaCache.get(cacheKey);
      if (cached) {
        setData(cached);
        setLoading(false);
        return;
      }

      // Fetch from API
      const response = await metadata.getEntityMetadata(entityType);
      const entityMetadata: EntityMetadata = response.data;

      // Apply view inheritance if viewName provided
      if (viewName) {
        const viewDef: ViewDefinition = {
          name: viewName,
          schema: {
            type: 'object',
            properties: {},
          },
        };
        schemaInheritance.registerView(viewDef);
        // In a real scenario, fetch the base view and merge
      }

      // Cache for 5 minutes
      await schemaCache.set(cacheKey, entityMetadata, 5 * 60 * 1000);

      setData(entityMetadata);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch schema';
      setError(message);
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (entityType) {
      void fetchSchema();
    }
  }, [entityType, viewName, fetchSchema]);

  return {
    metadata: data,
    loading,
    error,
    refresh: fetchSchema,
  };
};
