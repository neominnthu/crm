import React, { useEffect, useState, useCallback } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import { Edit as EditIcon, Delete as DeleteIcon, Add as AddIcon } from '@mui/icons-material';
import { entities } from '../services/api';
import { FieldMetadata } from './SchemaFormRenderer';

export interface DynamicEntity {
  id: string;
  tenant_id: string;
  entity_type: string;
  data: Record<string, any>;
  created_at: string;
  updated_at: string;
}

interface EntityListViewProps {
  entityType: string;
  fields: FieldMetadata[];
  onSelectEntity: (entity: DynamicEntity) => void;
  onCreateNew: () => void;
  onDelete?: (entityId: string) => Promise<void>;
}

const formatFieldLabel = (name: string): string => {
  return name
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
};

const formatValue = (value: any, fieldType?: string): string => {
  if (value === null || value === undefined) {
    return '-';
  }

  if (fieldType === 'boolean') {
    return value ? 'Yes' : 'No';
  }

  if (fieldType === 'date' && typeof value === 'string') {
    return new Date(value).toLocaleDateString();
  }

  if (typeof value === 'object') {
    return JSON.stringify(value).substring(0, 50) + '...';
  }

  return String(value).substring(0, 50);
};

export const EntityListView: React.FC<EntityListViewProps> = ({
  entityType,
  fields,
  onSelectEntity,
  onCreateNew,
  onDelete,
}) => {
  const [entities_data, setEntities] = useState<DynamicEntity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Load entities
  const loadEntities = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await entities.list(entityType);
      setEntities(response.data || []);
      setPage(0); // Reset to first page on new load
    } catch (err) {
      setError('Failed to load entities. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [entityType]);

  useEffect(() => {
    loadEntities();
  }, [loadEntities]);

  const handleChangePage = (_event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleSearch = (searchValue: string) => {
    setSearchTerm(searchValue);
    // Simple client-side filter - could be enhanced with backend search
    if (searchValue) {
      const lowerSearch = searchValue.toLowerCase();
      const filtered = entities_data.filter((entity) =>
        Object.values(entity.data).some(
          (value) =>
            value &&
            String(value).toLowerCase().includes(lowerSearch),
        ),
      );
      setEntities(filtered);
    } else {
      loadEntities();
    }
  };

  const handleDelete = async (id: string) => {
    if (!onDelete) return;

    if (!window.confirm('Are you sure you want to delete this entity?')) {
      return;
    }

    try {
      await onDelete(id);
      await loadEntities();
    } catch (err) {
      setError('Failed to delete entity');
    }
  };

  // Get display columns (first 5 fields or all if less)
  const displayFields = fields.slice(0, 5);

  // Paginate entities
  const paginatedEntities = entities_data.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  return (
    <Box sx={{ width: '100%' }}>
      {/* Toolbar */}
      <Toolbar
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 2,
        }}
      >
        <Typography variant="h6">
          {formatFieldLabel(entityType)} Records
        </Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<AddIcon />}
          onClick={onCreateNew}
        >
          New
        </Button>
      </Toolbar>

      {/* Search Bar */}
      <TextField
        fullWidth
        placeholder="Search entities..."
        value={searchTerm}
        onChange={(e) => handleSearch(e.target.value)}
        variant="outlined"
        size="small"
        sx={{ mb: 2 }}
      />

      {/* Error Display */}
      {error && (
        <Box
          sx={{
            mb: 2,
            p: 2,
            bgcolor: 'error.light',
            color: 'error.main',
            borderRadius: 1,
          }}
        >
          {error}
        </Box>
      )}

      {/* Loading State */}
      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {/* Table */}
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                  {displayFields.map((field) => (
                    <TableCell key={field.id} sx={{ fontWeight: 'bold' }}>
                      {formatFieldLabel(field.name)}
                    </TableCell>
                  ))}
                  <TableCell align="right" sx={{ fontWeight: 'bold' }}>
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedEntities.length > 0 ? (
                  paginatedEntities.map((entity) => (
                    <TableRow
                      key={entity.id}
                      sx={{
                        '&:hover': { backgroundColor: '#f9f9f9' },
                        cursor: 'pointer',
                      }}
                    >
                      {displayFields.map((field) => (
                        <TableCell key={field.id}>
                          {formatValue(
                            entity.data[field.name],
                            field.type,
                          )}
                        </TableCell>
                      ))}
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          <Tooltip title="Edit">
                            <IconButton
                              size="small"
                              onClick={() => onSelectEntity(entity)}
                              color="primary"
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          {onDelete && (
                            <Tooltip title="Delete">
                              <IconButton
                                size="small"
                                onClick={() => handleDelete(entity.id)}
                                color="error"
                              >
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={displayFields.length + 1} align="center">
                      <Typography color="text.secondary" sx={{ py: 3 }}>
                        No entities found
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Pagination */}
          <TablePagination
            rowsPerPageOptions={[5, 10, 25]}
            component="div"
            count={entities_data.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        </>
      )}
    </Box>
  );
};

export default EntityListView;
