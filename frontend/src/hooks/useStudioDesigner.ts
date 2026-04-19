// File: frontend/src/hooks/useStudioDesigner.ts
// Purpose: React hook for Studio Designer API operations
//
// Features:
// - Load entity schemas
// - Create new entity types
// - Update entity properties
// - Manage fields (add, update, remove)
// - Manage relationships

import { useState, useCallback } from 'react';

interface Entity {
  id?: string;
  entityType: string;
  label: string;
  description?: string;
  customMetadata?: any;
  fields?: any[];
  relationships?: any[];
}

interface UseStudioDesignerReturn {
  entities: Entity[];
  currentEntity: Entity | null;
  loading: boolean;
  error: string | null;
  loadEntities: () => Promise<void>;
  createEntity: (dto: any) => Promise<Entity>;
  updateEntity: (entityType: string, updates: Partial<Entity>) => Promise<Entity>;
  addField: (entityType: string, fieldDto: any) => Promise<void>;
  updateField: (entityType: string, fieldName: string, fieldDto: any) => Promise<void>;
  removeField: (entityType: string, fieldName: string) => Promise<void>;
  createRelationship: (dto: any) => Promise<void>;
}

const API_BASE = '/api/studio';

export const useStudioDesigner = (): UseStudioDesignerReturn => {
  const [entities, setEntities] = useState<Entity[]>([]);
  const [currentEntity, setCurrentEntity] = useState<Entity | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadEntities = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE}/entities`);
      if (!response.ok) throw new Error('Failed to load entities');
      
      const data = await response.json();
      setEntities(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load entities');
    } finally {
      setLoading(false);
    }
  }, []);

  const createEntity = useCallback(async (dto: any): Promise<Entity> => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE}/entities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto),
      });

      if (!response.ok) throw new Error('Failed to create entity');
      
      const entity = await response.json();
      return entity;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create entity';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateEntity = useCallback(
    async (entityType: string, updates: Partial<Entity>): Promise<Entity> => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`${API_BASE}/entities/${entityType}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updates),
        });

        if (!response.ok) throw new Error('Failed to update entity');
        
        const updated = await response.json();
        setCurrentEntity(updated);
        return updated;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to update entity';
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const addField = useCallback(
    async (entityType: string, fieldDto: any): Promise<void> => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`${API_BASE}/entities/${entityType}/fields`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(fieldDto),
        });

        if (!response.ok) throw new Error('Failed to add field');
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to add field';
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const updateField = useCallback(
    async (entityType: string, fieldName: string, fieldDto: any): Promise<void> => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `${API_BASE}/entities/${entityType}/fields/${fieldName}`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(fieldDto),
          },
        );

        if (!response.ok) throw new Error('Failed to update field');
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to update field';
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const removeField = useCallback(
    async (entityType: string, fieldName: string): Promise<void> => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `${API_BASE}/entities/${entityType}/fields/${fieldName}`,
          { method: 'DELETE' },
        );

        if (!response.ok) throw new Error('Failed to remove field');
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to remove field';
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const createRelationship = useCallback(async (dto: any): Promise<void> => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE}/relationships`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto),
      });

      if (!response.ok) throw new Error('Failed to create relationship');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create relationship';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    entities,
    currentEntity,
    loading,
    error,
    loadEntities,
    createEntity,
    updateEntity,
    addField,
    updateField,
    removeField,
    createRelationship,
  };
};