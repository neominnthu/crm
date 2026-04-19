// File: frontend/src/hooks/useAiAnalytics.ts
// Purpose: Hook for AI-powered data analysis and insights
//
// Features:
// - Analyze entity data patterns
// - Get business insights and recommendations
// - Identify trends
// - Cache analysis results

import { useState, useCallback } from 'react';
import api from '../services/api';

export interface AnalyticsResult {
  insights: string[];
  recommendations: string[];
  trends: string[];
  loading: boolean;
  error?: string;
  lastAnalyzed?: Date;
}

export const useAiAnalytics = (entityType: string, tenantId: string) => {
  const [analytics, setAnalytics] = useState<AnalyticsResult>({
    insights: [],
    recommendations: [],
    trends: [],
    loading: false,
  });

  const [cachedData, setCachedData] = useState<any[]>([]);

  /**
   * Analyze entity data and get AI insights
   */
  const analyze = useCallback(
    async (data: any[]) => {
      if (!data || data.length === 0) {
        setAnalytics({
          insights: [],
          recommendations: [],
          trends: [],
          loading: false,
        });
        return;
      }

      setAnalytics(prev => ({ ...prev, loading: true }));
      setCachedData(data);

      try {
        const response = await api.post('/ai/analyze', {
          entityType,
          tenantId,
          data,
        });

        setAnalytics({
          insights: response.data?.insights || [],
          recommendations: response.data?.recommendations || [],
          trends: response.data?.trends || [],
          loading: false,
          lastAnalyzed: new Date(),
        });
      } catch (error) {
        console.error('Error analyzing data:', error);
        setAnalytics(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to analyze data',
        }));
      }
    },
    [entityType, tenantId],
  );

  /**
   * Refresh analysis with current data
   */
  const refresh = useCallback(() => {
    if (cachedData.length > 0) {
      return analyze(cachedData);
    }
  }, [analyze, cachedData]);

  /**
   * Clear analytics cache
   */
  const clear = useCallback(() => {
    setAnalytics({
      insights: [],
      recommendations: [],
      trends: [],
      loading: false,
    });
    setCachedData([]);
  }, []);

  return {
    analyze,
    refresh,
    clear,
    analytics,
    hasCachedData: cachedData.length > 0,
  };
};