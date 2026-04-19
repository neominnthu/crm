import React, { useState, useCallback } from 'react';
import { WidthProvider, Responsive } from 'react-grid-layout';
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Typography,
  Fab,
} from '@mui/material';
import {
  Add,
} from '@mui/icons-material';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

import KPICard from './KPICard';
import ChartWidget from './ChartWidget';
import EntityListWidget from './EntityListWidget';
import { FieldMetadata } from '../SchemaFormRenderer';

const ResponsiveGridLayout = WidthProvider(Responsive);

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
  config: any; // Widget-specific configuration
}

export interface DashboardLayoutProps {
  widgets: DashboardWidget[];
  entityTypes: Array<{ name: string; fields: FieldMetadata[] }>;
  onWidgetsChange: (widgets: DashboardWidget[]) => void;
  onCreateNew?: () => void;
  onSelectEntity?: (entity: any) => void;
}

interface AddWidgetDialogProps {
  open: boolean;
  onClose: () => void;
  onAdd: (widget: Omit<DashboardWidget, 'id' | 'layout'>) => void;
  entityTypes: Array<{ name: string; fields: FieldMetadata[] }>;
}

const AddWidgetDialog: React.FC<AddWidgetDialogProps> = ({
  open,
  onClose,
  onAdd,
  entityTypes,
}) => {
  const [widgetType, setWidgetType] = useState<'kpi' | 'chart' | 'entity-list'>('kpi');
  const [title, setTitle] = useState('');
  const [entityType, setEntityType] = useState('');
  const [chartType, setChartType] = useState<'bar' | 'line' | 'pie' | 'doughnut'>('bar');

  const handleAdd = () => {
    if (!title.trim()) return;

    const baseConfig = { title };

    let config;
    switch (widgetType) {
      case 'kpi':
        config = {
          ...baseConfig,
          value: 0,
          change: 0,
          changeLabel: 'vs last month',
        };
        break;
      case 'chart':
        config = {
          ...baseConfig,
          type: chartType,
          data: [], // Will be populated with real data
        };
        break;
      case 'entity-list':
        config = {
          ...baseConfig,
          entityType,
          maxRows: 10,
        };
        break;
    }

    onAdd({
      type: widgetType,
      title,
      config,
    });

    // Reset form
    setTitle('');
    setEntityType('');
    setChartType('bar');
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Add Dashboard Widget</DialogTitle>
      <DialogContent>
        <FormControl fullWidth margin="normal">
          <InputLabel>Widget Type</InputLabel>
          <Select
            value={widgetType}
            onChange={(e) => setWidgetType(e.target.value as any)}
            label="Widget Type"
          >
            <MenuItem value="kpi">KPI Card</MenuItem>
            <MenuItem value="chart">Chart</MenuItem>
            <MenuItem value="entity-list">Entity List</MenuItem>
          </Select>
        </FormControl>

        <TextField
          fullWidth
          label="Widget Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          margin="normal"
        />

        {widgetType === 'chart' && (
          <FormControl fullWidth margin="normal">
            <InputLabel>Chart Type</InputLabel>
            <Select
              value={chartType}
              onChange={(e) => setChartType(e.target.value as any)}
              label="Chart Type"
            >
              <MenuItem value="bar">Bar Chart</MenuItem>
              <MenuItem value="line">Line Chart</MenuItem>
              <MenuItem value="pie">Pie Chart</MenuItem>
              <MenuItem value="doughnut">Doughnut Chart</MenuItem>
            </Select>
          </FormControl>
        )}

        {widgetType === 'entity-list' && (
          <FormControl fullWidth margin="normal">
            <InputLabel>Entity Type</InputLabel>
            <Select
              value={entityType}
              onChange={(e) => setEntityType(e.target.value)}
              label="Entity Type"
            >
              {entityTypes.map((entity) => (
                <MenuItem key={entity.name} value={entity.name}>
                  {entity.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleAdd} variant="contained" disabled={!title.trim()}>
          Add Widget
        </Button>
      </DialogActions>
    </Dialog>
  );
};

const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  widgets,
  entityTypes,
  onWidgetsChange,
  onCreateNew,
  onSelectEntity,
}) => {
  const [addDialogOpen, setAddDialogOpen] = useState(false);

  const handleLayoutChange = useCallback((layout: any[]) => {
    const updatedWidgets = widgets.map(widget => {
      const layoutItem = layout.find(l => l.i === widget.id);
      if (layoutItem) {
        return {
          ...widget,
          layout: {
            x: layoutItem.x,
            y: layoutItem.y,
            w: layoutItem.w,
            h: layoutItem.h,
          },
        };
      }
      return widget;
    });
    onWidgetsChange(updatedWidgets);
  }, [widgets, onWidgetsChange]);

  const handleAddWidget = (newWidget: Omit<DashboardWidget, 'id' | 'layout'>) => {
    const widget: DashboardWidget = {
      ...newWidget,
      id: `widget-${Date.now()}`,
      layout: {
        x: 0,
        y: 0,
        w: 4,
        h: 3,
        minW: 2,
        minH: 2,
      },
    };
    onWidgetsChange([...widgets, widget]);
  };

  const handleDeleteWidget = (widgetId: string) => {
    onWidgetsChange(widgets.filter(w => w.id !== widgetId));
  };

  const renderWidget = (widget: DashboardWidget) => {
    const commonProps = {
      onEdit: () => {
        // TODO: Implement widget editing
        console.log('Edit widget:', widget.id);
      },
      onDelete: () => handleDeleteWidget(widget.id),
    };

    switch (widget.type) {
      case 'kpi':
        return (
          <KPICard
            key={widget.id}
            title={widget.config.title}
            value={widget.config.value}
            change={widget.config.change}
            changeLabel={widget.config.changeLabel}
            {...commonProps}
          />
        );

      case 'chart':
        return (
          <ChartWidget
            key={widget.id}
            title={widget.config.title}
            type={widget.config.type}
            data={widget.config.data || []}
            {...commonProps}
          />
        );

      case 'entity-list':
        const currentEntityType = entityTypes.find(et => et.name === widget.config.entityType);
        if (!currentEntityType) {
          return (
            <Box
              key={widget.id}
              sx={{
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px dashed',
                borderColor: 'divider',
                borderRadius: 1,
              }}
            >
              <Typography color="text.secondary">
                Entity type "{widget.config.entityType}" not found
              </Typography>
            </Box>
          );
        }
        return (
          <EntityListWidget
            key={widget.id}
            title={widget.config.title}
            entityType={widget.config.entityType}
            fields={currentEntityType.fields}
            maxRows={widget.config.maxRows}
            onCreateNew={onCreateNew}
            onSelectEntity={onSelectEntity}
            {...commonProps}
          />
        );

      default:
        return (
          <Box
            key={widget.id}
            sx={{
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 1,
            }}
          >
            <Typography>Unknown widget type</Typography>
          </Box>
        );
    }
  };

  const layouts = {
    lg: widgets.map(widget => ({
      i: widget.id,
      x: widget.layout.x,
      y: widget.layout.y,
      w: widget.layout.w,
      h: widget.layout.h,
      minW: widget.layout.minW || 2,
      minH: widget.layout.minH || 2,
    })),
  };

  return (
    <Box sx={{ width: '100%', height: '100%', position: 'relative' }}>
      <ResponsiveGridLayout
        className="layout"
        layouts={layouts}
        onLayoutChange={handleLayoutChange}
        breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
        cols={{ lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }}
        rowHeight={100}
        margin={[16, 16]}
        containerPadding={[16, 16]}
        isDraggable
        isResizable
        draggableHandle=".widget-actions"
      >
        {widgets.map(widget => (
          <div key={widget.id}>
            {renderWidget(widget)}
          </div>
        ))}
      </ResponsiveGridLayout>

      <Fab
        color="primary"
        aria-label="add widget"
        onClick={() => setAddDialogOpen(true)}
        sx={{
          position: 'fixed',
          bottom: 16,
          right: 16,
        }}
      >
        <Add />
      </Fab>

      <AddWidgetDialog
        open={addDialogOpen}
        onClose={() => setAddDialogOpen(false)}
        onAdd={handleAddWidget}
        entityTypes={entityTypes}
      />
    </Box>
  );
};

export default DashboardLayout;