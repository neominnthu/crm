// File: frontend/src/hooks/useAiSearch.ts
// Purpose: Hook for AI-powered natural language search
//
// Features:
// - Convert natural language queries to domain filters
// - Get smart search recommendations
// - Analyze query patterns
// - Cache results for performance

import { useState, useCallback } from 'react';
import api from '../services/api';

export interface AiSearchResult {
  query: string;
  domain: any[][];
  suggestions: string[];
  loading: boolean;
  error?: string;
}

export const useAiSearch = (entityType: string, tenantId: string) => {
  const [searchResults, setSearchResults] = useState<AiSearchResult>({
    query: '',
    domain: [],
    suggestions: [],
    loading: false,
  });

  const [history, setHistory] = useState<string[]>([]);

  /**
   * Process natural language query and convert to domain filters
   */
  const search = useCallback(
    async (query: string) => {
      if (!query.trim()) {
        setSearchResults({
          query: '',
          domain: [],
          suggestions: [],
          loading: false,
        });
        return;
      }

      setSearchResults(prev => ({ ...prev, loading: true }));

      try {
        const response = await api.post('/ai/natural-query', {
          query,
          entityType,
          tenantId,
        });

        setSearchResults({
          query,
          domain: response.data?.domain || [],
          suggestions: [],
          loading: false,
        });

        // Add to history
        setHistory(prev => {
          const updated = [query, ...prev.filter(q => q !== query)];
          return updated.slice(0, 10); // Keep last 10
        });
      } catch (error) {
        console.error('Error performing AI search:', error);
        setSearchResults(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to process query',
        }));
      }
    },
    [entityType, tenantId],
  );

  /**
   * Get smart search recommendations based on history
   */
  const getRecommendations = useCallback(async () => {
    try {
      const response = await api.post(
        '/ai/search-recommendations',
        {
          entityType,
          tenantId,
          userHistory: history,
        },
      );

      setSearchResults(prev => ({
        ...prev,
        suggestions: response.data?.suggestions || [],
      }));

      return response.data?.suggestions || [];
    } catch (error) {
      console.error('Failed to get recommendations', error);
      return [];
    }
  }, [entityType, tenantId, history]);

  /**
   * Clear search history and results
   */
  const clearHistory = useCallback(() => {
    setHistory([]);
    setSearchResults({
      query: '',
      domain: [],
      suggestions: [],
      loading: false,
    });
  }, []);

  return {
    search,
    getRecommendations,
    clearHistory,
    results: searchResults,
    history,
  };
};