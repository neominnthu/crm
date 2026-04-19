// File: frontend/src/hooks/useWorkflowSuggestions.ts
// Purpose: Hook for AI-powered workflow automation suggestions
//
// Features:
// - Generate workflow suggestions from data patterns
// - Filter by confidence level
// - Apply suggested workflows
// - Cache suggestions

import { useState, useCallback } from 'react';
import api from '../services/api';

export interface WorkflowSuggestion {
  trigger: string;
  conditions: any[][];
  actions: any[];
  confidence: number;
  reasoning: string;
}

export interface SuggestionsResult {
  suggestions: WorkflowSuggestion[];
  loading: boolean;
  error?: string;
}

export const useWorkflowSuggestions = (
  entityType: string,
  tenantId: string,
) => {
  const [result, setResult] = useState<SuggestionsResult>({
    suggestions: [],
    loading: false,
  });

  /**
   * Generate workflow suggestions based on entity data
   */
  const generateSuggestions = useCallback(
    async (sampleData: any[]) => {
      if (!sampleData || sampleData.length === 0) {
        setResult({
          suggestions: [],
          loading: false,
        });
        return;
      }

      setResult(prev => ({ ...prev, loading: true }));

      try {
        const response = await api.post(
          '/ai/workflow-suggestions',
          {
            entityType,
            tenantId,
            sampleData,
          },
        );

        const suggestions = Array.isArray(response.data)
          ? response.data
          : response.data?.suggestions || [];

        setResult({
          suggestions,
          loading: false,
        });

        return suggestions;
      } catch (error) {
        console.error('Error generating workflow suggestions:', error);
        setResult(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to generate suggestions',
        }));
        return [];
      }
    },
    [entityType, tenantId],
  );

  /**
   * Filter suggestions by confidence level
   */
  const filterByConfidence = useCallback(
    (minConfidence: number = 0.7): WorkflowSuggestion[] => {
      return result.suggestions.filter(s => s.confidence >= minConfidence);
    },
    [result.suggestions],
  );

  /**
   * Clear suggestions
   */
  const clear = useCallback(() => {
    setResult({
      suggestions: [],
      loading: false,
    });
  }, []);

  return {
    generateSuggestions,
    filterByConfidence,
    clear,
    result,
  };
};