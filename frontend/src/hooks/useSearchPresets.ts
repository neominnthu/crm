/**
 * useSearchPresets Hook
 * Manages saved search and filter presets for DataTable
 */

import { useState, useCallback } from 'react';

export interface SearchPreset {
  id: string;
  name: string;
  searchTerm?: string;
  domainFilter?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  createdAt: Date;
}

const STORAGE_KEY = 'crm_search_presets';

/**
 * Get presets from localStorage
 */
const loadPresetsFromStorage = (): SearchPreset[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    return JSON.parse(stored);
  } catch {
    return [];
  }
};

/**
 * Save presets to localStorage
 */
const savePresetsToStorage = (presets: SearchPreset[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
  } catch (error) {
    console.error('Failed to save presets:', error);
  }
};

export const useSearchPresets = (entityType: string) => {
  const [presets, setPresets] = useState<SearchPreset[]>(() => {
    const all = loadPresetsFromStorage();
    return all.filter((p) => p.id.startsWith(`${entityType}_`));
  });

  /**
   * Create new preset
   */
  const createPreset = useCallback(
    (name: string, config: Omit<SearchPreset, 'id' | 'createdAt' | 'name'>) => {
      const preset: SearchPreset = {
        id: `${entityType}_${Date.now()}`,
        name,
        ...config,
        createdAt: new Date(),
      };

      const newPresets = [...presets, preset];
      setPresets(newPresets);

      // Also save all presets
      const allPresets = loadPresetsFromStorage();
      savePresetsToStorage([...allPresets.filter((p) => !p.id.startsWith(`${entityType}_`)), ...newPresets]);

      return preset;
    },
    [entityType, presets]
  );

  /**
   * Update preset
   */
  const updatePreset = useCallback(
    (id: string, updates: Partial<SearchPreset>) => {
      const newPresets = presets.map((p) => (p.id === id ? { ...p, ...updates } : p));
      setPresets(newPresets);

      const allPresets = loadPresetsFromStorage();
      savePresetsToStorage([
        ...allPresets.filter((p) => !p.id.startsWith(`${entityType}_`)),
        ...newPresets,
      ]);
    },
    [entityType, presets]
  );

  /**
   * Delete preset
   */
  const deletePreset = useCallback(
    (id: string) => {
      const newPresets = presets.filter((p) => p.id !== id);
      setPresets(newPresets);

      const allPresets = loadPresetsFromStorage();
      savePresetsToStorage([
        ...allPresets.filter((p) => !p.id.startsWith(`${entityType}_`)),
        ...newPresets,
      ]);
    },
    [entityType, presets]
  );

  /**
   * Get preset by ID
   */
  const getPreset = useCallback(
    (id: string) => presets.find((p) => p.id === id),
    [presets]
  );

  /**
   * List all presets
   */
  const listPresets = useCallback(() => presets, [presets]);

  return {
    presets,
    createPreset,
    updatePreset,
    deletePreset,
    getPreset,
    listPresets,
  };
};
