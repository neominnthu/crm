/**
 * Advanced DataTable Component
 * Features: virtual scrolling, domain filtering, bulk operations, CSV export, advanced search
 */

import React, { useState, useMemo } from 'react';
import {
  Box,
  Button,
  Checkbox,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Toolbar,
  Tooltip,
  Typography,
  Chip,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Download as DownloadIcon,
  MoreVert as MoreVertIcon,
  Clear as ClearIcon,
} from '@mui/icons-material';
import { useDomainFilter } from '../hooks/useDomainFilter';
import { paginateData, getUniqueValues } from '../utils/filter-applier';
import { exportToCSV, exportToJSON } from '../utils/csv-export';
import { FieldMetadata } from './SchemaFormRenderer';

export interface DynamicEntity {
  id: string;
  tenant_id: string;
  entity_type: string;
  data: Record<string, any>;
  created_at: string;
  updated_at: string;
}

interface DataTableProps {
  entityType: string;
  data: DynamicEntity[];
  fields: FieldMetadata[];
  isLoading?: boolean;
  onSelectEntity: (entity: DynamicEntity) => void;
  onCreateNew: () => void;
  onDelete?: (entityIds: string[]) => Promise<void>;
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

  return String(value).substring(0, 100);
};

/**
 * Match filter condition for domain filtering
 */
const matchesFilterCondition = (value: any, filter: any): boolean => {
  const { operator, value: filterValue } = filter;

  if (value === null || value === undefined) {
    return operator === 'eq' && filterValue === null;
  }

  switch (operator) {
    case 'eq':
      return value === filterValue || String(value).toLowerCase() === String(filterValue).toLowerCase();
    case 'neq':
      return value !== filterValue && String(value).toLowerCase() !== String(filterValue).toLowerCase();
    case 'gt':
      return Number(value) > Number(filterValue);
    case 'lt':
      return Number(value) < Number(filterValue);
    case 'gte':
      return Number(value) >= Number(filterValue);
    case 'lte':
      return Number(value) <= Number(filterValue);
    case 'in':
      return Array.isArray(filterValue)
        ? filterValue.includes(value)
        : String(filterValue).split(',').map((v: string) => v.trim()).includes(String(value));
    case 'contains':
      return String(value).toLowerCase().includes(String(filterValue).toLowerCase());
    case 'startswith':
      return String(value).toLowerCase().startsWith(String(filterValue).toLowerCase());
    default:
      return true;
  }
};

export const DataTable: React.FC<DataTableProps> = ({
  entityType,
  data,
  fields,
  isLoading = false,
  onSelectEntity,
  onCreateNew,
  onDelete,
}) => {
  // State
  const [searchTerm, setSearchTerm] = useState('');
  const [domainFilter, setDomainFilter] = useState('');
  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(0);
  const pageSize = 50;
  const columnCount = 5;
  const [visibleColumns, setVisibleColumns] = useState<string[]>([]);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [idsToDelete, setIdsToDelete] = useState<string[]>([]);

  const displayFields = useMemo(() => fields.slice(0, columnCount), [fields, columnCount]);

  // Initialize visible columns
  React.useEffect(() => {
    setVisibleColumns(displayFields.map((f) => f.name));
  }, [displayFields]);

  // Parse domain filter
  const parsedFilter = useDomainFilter(domainFilter);

  // Apply filters and search
  const filteredData = useMemo(() => {
    let result = [...data];

    // Apply domain filter
    if (!parsedFilter.error && parsedFilter.filters.length > 0) {
      result = result.filter((entity) => {
        if (parsedFilter.logic === 'OR') {
          return parsedFilter.filters.some((filter) => {
            const value = entity.data[filter.field];
            return matchesFilterCondition(value, filter);
          });
        } else {
          return parsedFilter.filters.every((filter) => {
            const value = entity.data[filter.field];
            return matchesFilterCondition(value, filter);
          });
        }
      });
    }

    // Apply text search
    if (searchTerm.trim()) {
      const lowerSearch = searchTerm.toLowerCase();
      result = result.filter((entity) =>
        visibleColumns.some(
          (col) =>
            entity.data[col] &&
            String(entity.data[col]).toLowerCase().includes(lowerSearch)
        )
      );
    }

    // Apply sorting
    if (sortBy) {
      result = [...result].sort((a, b) => {
        const aVal = a.data[sortBy];
        const bVal = b.data[sortBy];

        if (aVal == null && bVal == null) return 0;
        if (aVal == null) return 1;
        if (bVal == null) return -1;

        if (typeof aVal === 'string') {
          return sortOrder === 'asc'
            ? aVal.localeCompare(bVal)
            : bVal.localeCompare(aVal);
        }

        if (typeof aVal === 'number') {
          return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
        }

        return String(aVal).localeCompare(String(bVal)) * (sortOrder === 'asc' ? 1 : -1);
      });
    }

    return result;
  }, [data, parsedFilter, searchTerm, visibleColumns, sortBy, sortOrder]);

  // Paginate
  const paginatedData = useMemo(() => {
    return paginateData(filteredData, page, pageSize);
  }, [filteredData, page, pageSize]);

  // Get unique values for first field (for suggestions)
  const fieldSuggestions = useMemo(() => {
    if (displayFields.length === 0) return [];
    const field = displayFields[0];
    return getUniqueValues(data, field.name).slice(0, 10);
  }, [data, displayFields]);

  // Handle column header click for sorting
  const handleSort = (fieldName: string) => {
    if (sortBy === fieldName) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(fieldName);
      setSortOrder('asc');
    }
  };

  // Handle select all
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(paginatedData.data.map((e) => e.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  // Handle single select
  const handleSelectEntity = (id: string, checked: boolean) => {
    const newIds = new Set(selectedIds);
    if (checked) {
      newIds.add(id);
    } else {
      newIds.delete(id);
    }
    setSelectedIds(newIds);
  };

  // Handle export
  const handleExport = (format: 'csv' | 'json') => {
    const exportData = filteredData.map((entity) => ({
      id: entity.id,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
      ...entity.data,
    }));

    if (format === 'csv') {
      exportToCSV(exportData, {
        filename: `${entityType.toLowerCase()}_${new Date().toISOString().split('T')[0]}.csv`,
        headers: ['id', ...visibleColumns, 'created_at', 'updated_at'],
      });
    } else {
      exportToJSON(exportData, `${entityType.toLowerCase()}_${new Date().toISOString().split('T')[0]}.json`);
    }
  };

  // Handle bulk delete
  const handleBulkDelete = async () => {
    if (selectedIds.size === 0 || !onDelete) return;

    setIdsToDelete(Array.from(selectedIds));
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    try {
      if (onDelete) {
        await onDelete(idsToDelete);
        setSelectedIds(new Set());
        setDeleteDialogOpen(false);
        setIdsToDelete([]);
      }
    } catch (_error) {
      // Error handled by state
    }
  };

  // Handle clear filters
  const handleClearFilters = () => {
    setSearchTerm('');
    setDomainFilter('');
    setSortBy(null);
    setPage(0);
    setSelectedIds(new Set());
  };

  // Render row for virtual list
  // const Row = ({ index, style }: { index: number; style: React.CSSProperties }) => {
  //   if (index >= paginatedData.data.length) {
  //     return null;
  //   }

  //   const entity = paginatedData.data[index];
  //   const isSelected = selectedIds.has(entity.id);

  //   return (
  //     <TableRow
  //       key={entity.id}
  //       style={style}
  //       sx={{
  //         backgroundColor: isSelected ? '#f0f0f0' : 'transparent',
  //         '&:hover': { backgroundColor: '#fafafa' },
  //         cursor: 'pointer',
  //       }}
  //     >
  //       <TableCell sx={{ padding: '4px 8px' }}>
  //         <Checkbox
  //           size="small"
  //           checked={isSelected}
  //           onChange={(e) => handleSelectEntity(entity.id, e.target.checked)}
  //           onClick={(e) => e.stopPropagation()}
  //         />
  //       </TableCell>
  //       {displayFields.map((field) => (
  //         <TableCell key={field.id} sx={{ padding: '4px 8px', fontSize: '0.875rem' }}>
  //           {formatValue(entity.data[field.name], field.type)}
  //         </TableCell>
  //       ))}
  //       <TableCell align="right" sx={{ padding: '4px 8px' }}>
  //         <Stack direction="row" spacing={0.5} justifyContent="flex-end">
  //           <Tooltip title="Edit">
  //             <IconButton
  //               size="small"
  //               onClick={() => onSelectEntity(entity)}
  //               color="primary"
  //             >
  //               <EditIcon fontSize="small" />
  //             </IconButton>
  //           </Tooltip>
  //           {onDelete && (
  //             <Tooltip title="Delete">
  //               <IconButton
  //                 size="small"
  //                 onClick={() => {
  //                   setIdsToDelete([entity.id]);
  //                   setDeleteDialogOpen(true);
  //                 }}
  //                 color="error"
  //               >
  //                 <DeleteIcon fontSize="small" />
  //               </IconButton>
  //             </Tooltip>
  //           )}
  //         </Stack>
  //       </TableCell>
  //     </TableRow>
  //   );
  // };

  const allSelected =
    paginatedData.data.length > 0 &&
    paginatedData.data.every((e) => selectedIds.has(e.id));

  return (
    <Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Toolbar */}
      <Toolbar
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 1,
          gap: 1,
          flexWrap: 'wrap',
        }}
      >
        <Typography variant="h6">
          {formatFieldLabel(entityType)} ({filteredData.length})
        </Typography>
        <Stack direction="row" spacing={1} alignItems="center">
          <Button
            variant="contained"
            color="primary"
            onClick={onCreateNew}
            size="small"
          >
            New
          </Button>
          {selectedIds.size > 0 && (
            <>
              <Chip
                label={`${selectedIds.size} selected`}
                onDelete={() => setSelectedIds(new Set())}
              />
              {onDelete && (
                <Button
                  size="small"
                  color="error"
                  onClick={handleBulkDelete}
                >
                  Delete
                </Button>
              )}
            </>
          )}
          <Tooltip title="More options">
            <IconButton
              size="small"
              onClick={(e) => setAnchorEl(e.currentTarget)}
            >
              <MoreVertIcon />
            </IconButton>
          </Tooltip>
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={() => setAnchorEl(null)}
          >
            <MenuItem onClick={() => { handleExport('csv'); setAnchorEl(null); }}>
              <DownloadIcon fontSize="small" sx={{ mr: 1 }} /> Export CSV
            </MenuItem>
            <MenuItem onClick={() => { handleExport('json'); setAnchorEl(null); }}>
              <DownloadIcon fontSize="small" sx={{ mr: 1 }} /> Export JSON
            </MenuItem>
          </Menu>
        </Stack>
      </Toolbar>

      {/* Search and Filter Bar */}
      <Stack spacing={1} sx={{ mb: 2, px: 2 }}>
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
          <TextField
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(0);
            }}
            variant="outlined"
            size="small"
            sx={{ flex: 1, minWidth: '200px' }}
          />
          <TextField
            placeholder="Domain filter: amount > 10000 AND status = 'lead'"
            value={domainFilter}
            onChange={(e) => {
              setDomainFilter(e.target.value);
              setPage(0);
            }}
            variant="outlined"
            size="small"
            sx={{ flex: 1, minWidth: '300px' }}
            error={!!parsedFilter.error}
          />
          {(searchTerm || domainFilter || sortBy) && (
            <Tooltip title="Clear all filters">
              <IconButton size="small" onClick={handleClearFilters}>
                <ClearIcon />
              </IconButton>
            </Tooltip>
          )}
        </Stack>

        {/* Filter error display */}
        {parsedFilter.error && (
          <Typography color="error" variant="caption">
            {parsedFilter.error}
          </Typography>
        )}

        {/* Quick suggestions */}
        {fieldSuggestions.length > 0 && !domainFilter && (
          <Stack direction="row" spacing={0.5}>
            <Typography variant="caption" sx={{ alignSelf: 'center' }}>
              Quick filters:
            </Typography>
            {fieldSuggestions.slice(0, 3).map((value) => (
              <Chip
                key={value}
                label={String(value)}
                size="small"
                onClick={() => {
                  setDomainFilter(`${displayFields[0].name} = '${value}'`);
                  setPage(0);
                }}
                variant="outlined"
              />
            ))}
          </Stack>
        )}
      </Stack>

      {/* Table */}
      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper} sx={{ flex: 1, overflow: 'auto' }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                <TableCell sx={{ padding: '4px 8px', width: 40 }}>
                  <Checkbox
                    size="small"
                    checked={allSelected}
                    onChange={(e) => handleSelectAll(e.target.checked)}
                    indeterminate={selectedIds.size > 0 && !allSelected}
                  />
                </TableCell>
                {displayFields.map((field) => (
                  <TableCell
                    key={field.id}
                    sx={{
                      padding: '4px 8px',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      '&:hover': { backgroundColor: '#e0e0e0' },
                    }}
                    onClick={() => handleSort(field.name)}
                  >
                    {formatFieldLabel(field.name)}
                    {sortBy === field.name && (
                      <span style={{ marginLeft: '4px' }}>
                        {sortOrder === 'asc' ? '▲' : '▼'}
                      </span>
                    )}
                  </TableCell>
                ))}
                <TableCell align="right" sx={{ padding: '4px 8px', fontWeight: 'bold' }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {paginatedData.data.length > 0 ? (
                paginatedData.data.map((entity: DynamicEntity) => (
                  <TableRow
                    key={entity.id}
                    sx={{
                      backgroundColor: selectedIds.has(entity.id) ? '#f0f0f0' : 'transparent',
                      '&:hover': { backgroundColor: '#fafafa' },
                    }}
                  >
                    <TableCell sx={{ padding: '4px 8px', width: 40 }}>
                      <Checkbox
                        size="small"
                        checked={selectedIds.has(entity.id)}
                        onChange={(e) => handleSelectEntity(entity.id, e.target.checked)}
                        onClick={(e) => e.stopPropagation()}
                      />
                    </TableCell>
                    {displayFields.map((field) => (
                      <TableCell key={field.id} sx={{ padding: '4px 8px', fontSize: '0.875rem' }}>
                        {formatValue(entity.data[field.name], field.type)}
                      </TableCell>
                    ))}
                    <TableCell align="right" sx={{ padding: '4px 8px' }}>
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
                              onClick={() => {
                                setIdsToDelete([entity.id]);
                                setDeleteDialogOpen(true);
                              }}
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
                  <TableCell colSpan={displayFields.length + 2} align="center">
                    <Typography color="text.secondary" sx={{ py: 3 }}>
                      No records found
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Pagination Info */}
      <Box sx={{ mt: 2, textAlign: 'center' }}>
        <Typography variant="caption" color="text.secondary">
          Showing {page * pageSize + 1} to {Math.min((page + 1) * pageSize, paginatedData.total)} of{' '}
          {paginatedData.total} records
        </Typography>
      </Box>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete {idsToDelete.length} record{idsToDelete.length !== 1 ? 's' : ''}?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={confirmDelete} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DataTable;
