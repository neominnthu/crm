import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Button,
  CircularProgress,
} from '@mui/material';
import {
  MoreVert,
  Add,
  Refresh,
} from '@mui/icons-material';
import { entities as entitiesApi } from '../../services/api';
import { FieldMetadata } from '../SchemaFormRenderer';

export interface EntityListWidgetProps {
  title: string;
  entityType: string;
  fields: FieldMetadata[];
  maxRows?: number;
  onEdit?: () => void;
  onCreateNew?: () => void;
  onSelectEntity?: (entity: any) => void;
}

interface DynamicEntity {
  id: string;
  tenant_id: string;
  entity_type: string;
  data: Record<string, any>;
  created_at: string;
  updated_at: string;
}

const EntityListWidget: React.FC<EntityListWidgetProps> = ({
  title,
  entityType,
  fields,
  maxRows = 10,
  onEdit,
  onCreateNew,
  onSelectEntity,
}) => {
  const [entities, setEntities] = useState<DynamicEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEntities = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await entitiesApi.list(entityType);
      setEntities(response.data.slice(0, maxRows));
    } catch (err) {
      setError('Failed to load entities');
      console.error('Error loading entities:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadEntities();
  }, [entityType, loadEntities]);

  const formatFieldValue = (field: FieldMetadata, value: any) => {
    if (value === null || value === undefined) return '-';

    switch (field.type) {
      case 'boolean':
        return value ? 'Yes' : 'No';
      case 'date':
      case 'datetime':
        return new Date(value).toLocaleDateString();
      case 'number':
        return typeof value === 'number' ? value.toLocaleString() : value;
      case 'select':
      case 'multiselect':
        if (Array.isArray(value)) {
          return value.map(v => (
            <Chip key={v} label={v} size="small" sx={{ mr: 0.5, mb: 0.5 }} />
          ));
        }
        return <Chip label={value} size="small" />;
      default:
        return String(value);
    }
  };

  const displayFields = fields.slice(0, 4); // Show first 4 fields

  const renderContent = () => {
    if (loading) {
      return (
        <Box display="flex" justifyContent="center" alignItems="center" flexGrow={1}>
          <CircularProgress size={40} />
        </Box>
      );
    }
    if (error) {
      return (
        <Box display="flex" justifyContent="center" alignItems="center" flexGrow={1}>
          <Typography color="error">{error}</Typography>
        </Box>
      );
    }
    if (entities.length === 0) {
      return (
        <Box display="flex" justifyContent="center" alignItems="center" flexGrow={1}>
          <Typography color="text.secondary">No {entityType} found</Typography>
        </Box>
      );
    }
    return (
      <TableContainer component={Paper} sx={{ flexGrow: 1, maxHeight: 300 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              {displayFields.map((field) => (
                <TableCell key={field.name} sx={{ fontWeight: 'bold', fontSize: '0.875rem' }}>
                  {field.label || field.name}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {entities.map((entity) => (
              <TableRow
                key={entity.id}
                hover
                onClick={() => onSelectEntity?.(entity)}
                sx={{ cursor: onSelectEntity ? 'pointer' : 'default' }}
              >
                {displayFields.map((field) => (
                  <TableCell key={field.name} sx={{ fontSize: '0.875rem' }}>
                    {formatFieldValue(field, entity.data[field.name])}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    );
  };

  return (
    <Card
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        '&:hover .widget-actions': {
          opacity: 1,
        },
      }}
    >
      <Box
        className="widget-actions"
        sx={{
          position: 'absolute',
          top: 8,
          right: 8,
          opacity: 0,
          transition: 'opacity 0.2s',
          zIndex: 1,
        }}
      >
        <IconButton size="small" onClick={() => loadEntities()}>
          <Refresh fontSize="small" />
        </IconButton>
        <IconButton size="small" onClick={onEdit}>
          <MoreVert fontSize="small" />
        </IconButton>
      </Box>

      <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
          <Typography variant="h6">
            {title}
          </Typography>
          {onCreateNew && (
            <Button
              size="small"
              startIcon={<Add />}
              onClick={onCreateNew}
              variant="outlined"
            >
              Add
            </Button>
          )}
        </Box>

        {renderContent()}
      </CardContent>
    </Card>
  );
};

export default EntityListWidget;