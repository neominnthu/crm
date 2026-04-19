import { useState, useEffect, useCallback } from 'react';
import { entities as entitiesApi, metadata } from '../services/api';
import { FieldMetadata } from '../components/SchemaFormRenderer';

export interface DashboardWidget {
  id: string;
  type: 'kpi' | 'chart' | 'entity-list';
  title: string;
  layout: {
    x: number;
    y: number;
    w: number;
    h: number;
    minW?: number;
    minH?: number;
  };
  config: any;
}

export interface EntityType {
  name: string;
  fields: FieldMetadata[];
}

export const useDashboard = () => {
  const [widgets, setWidgets] = useState<DashboardWidget[]>([]);
  const [entityTypes, setEntityTypes] = useState<EntityType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load entity types from metadata
  const loadEntityTypes = useCallback(async () => {
    try {
      const response = await metadata.getEntities();
      const types: EntityType[] = response.data.map((entity: any) => ({
        name: entity.name,
        fields: entity.fields || [],
      }));
      setEntityTypes(types);
    } catch (err) {
      console.error('Error loading entity types:', err);
      setError('Failed to load entity types');
    }
  }, []);

  // Load dashboard configuration (for now, using localStorage)
  const loadDashboardConfig = useCallback(() => {
    try {
      const saved = localStorage.getItem('crm-dashboard-config');
      if (saved) {
        const config = JSON.parse(saved);
        setWidgets(config.widgets || []);
      } else {
        // Default dashboard widgets
        setWidgets([
          {
            id: 'kpi-1',
            type: 'kpi',
            title: 'Total Entities',
            layout: { x: 0, y: 0, w: 3, h: 2, minW: 2, minH: 2 },
            config: {
              value: 0,
              change: 5.2,
              changeLabel: 'vs last month',
            },
          },
          {
            id: 'kpi-2',
            type: 'kpi',
            title: 'Active Workflows',
            layout: { x: 3, y: 0, w: 3, h: 2, minW: 2, minH: 2 },
            config: {
              value: 12,
              change: -2.1,
              changeLabel: 'vs last month',
            },
          },
          {
            id: 'chart-1',
            type: 'chart',
            title: 'Entity Distribution',
            layout: { x: 6, y: 0, w: 6, h: 4, minW: 4, minH: 3 },
            config: {
              type: 'pie',
              data: [
                { label: 'Users', value: 45 },
                { label: 'Companies', value: 30 },
                { label: 'Products', value: 15 },
                { label: 'Orders', value: 10 },
              ],
            },
          },
        ]);
      }
    } catch (err) {
      console.error('Error loading dashboard config:', err);
      setError('Failed to load dashboard configuration');
    }
  }, []);

  // Save dashboard configuration
  const saveDashboardConfig = useCallback((newWidgets: DashboardWidget[]) => {
    try {
      localStorage.setItem('crm-dashboard-config', JSON.stringify({
        widgets: newWidgets,
        lastUpdated: new Date().toISOString(),
      }));
      setWidgets(newWidgets);
    } catch (err) {
      console.error('Error saving dashboard config:', err);
      setError('Failed to save dashboard configuration');
    }
  }, []);

  // Update KPI data with real data
  const updateKPIData = useCallback(async () => {
    try {
      // Get total count for each entity type
      const kpiUpdates: { [key: string]: number } = {};

      for (const entityType of entityTypes) {
        try {
          const response = await entitiesApi.list(entityType.name);
          kpiUpdates[entityType.name] = response.data.length;
        } catch (err) {
          console.error(`Error loading ${entityType.name} count:`, err);
        }
      }

      // Update KPI widgets with real data
      setWidgets(currentWidgets =>
        currentWidgets.map(widget => {
          if (widget.type === 'kpi' && widget.config.entityType) {
            const count = kpiUpdates[widget.config.entityType] || 0;
            return {
              ...widget,
              config: {
                ...widget.config,
                value: count,
              },
            };
          }
          return widget;
        })
      );
    } catch (err) {
      console.error('Error updating KPI data:', err);
    }
  }, [entityTypes]);

  // Update chart data with real data
  const updateChartData = useCallback(async () => {
    try {
      const entityCounts: { [key: string]: number } = {};

      for (const entityType of entityTypes) {
        try {
          const response = await entitiesApi.list(entityType.name);
          entityCounts[entityType.name] = response.data.length;
        } catch (err) {
          console.error(`Error loading ${entityType.name} count:`, err);
        }
      }

      // Update chart widgets
      setWidgets(currentWidgets =>
        currentWidgets.map(widget => {
          if (widget.type === 'chart' && widget.config.autoUpdate) {
            const chartData = Object.entries(entityCounts).map(([label, value]) => ({
              label,
              value,
            }));

            return {
              ...widget,
              config: {
                ...widget.config,
                data: chartData,
              },
            };
          }
          return widget;
        })
      );
    } catch (err) {
      console.error('Error updating chart data:', err);
    }
  }, [entityTypes]);

  // Initialize dashboard
  useEffect(() => {
    const initialize = async () => {
      setLoading(true);
      await loadEntityTypes();
      loadDashboardConfig();
      setLoading(false);
    };

    initialize();
  }, [loadEntityTypes, loadDashboardConfig]);

  // Update data when entity types change
  useEffect(() => {
    if (entityTypes.length > 0) {
      updateKPIData();
      updateChartData();
    }
  }, [entityTypes, updateKPIData, updateChartData]);

  // Set up real-time updates (polling for now, WebSocket integration later)
  useEffect(() => {
    const interval = setInterval(() => {
      updateKPIData();
      updateChartData();
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, [updateKPIData, updateChartData]);

  return {
    widgets,
    entityTypes,
    loading,
    error,
    saveDashboardConfig,
    refreshData: () => {
      updateKPIData();
      updateChartData();
    },
  };
};