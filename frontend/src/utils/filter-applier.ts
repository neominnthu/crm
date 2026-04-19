/**
 * Filter Applier Utility
 * Applies parsed domain filters to data
 */

import { DomainFilter, ParsedDomain } from '../hooks/useDomainFilter';

/**
 * Check if value matches filter condition
 */
const matchesCondition = (value: any, filter: DomainFilter): boolean => {
  const { operator, value: filterValue } = filter;

  // Handle null/undefined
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
        : String(filterValue).split(',').map((v) => v.trim()).includes(String(value));
    case 'contains':
      return String(value).toLowerCase().includes(String(filterValue).toLowerCase());
    case 'startswith':
      return String(value).toLowerCase().startsWith(String(filterValue).toLowerCase());
    default:
      return true;
  }
};

/**
 * Apply parsed domain filters to data array
 */
export const applyFilters = (
  data: Record<string, any>[],
  parsed: ParsedDomain
): Record<string, any>[] => {
  if (!parsed.filters || parsed.filters.length === 0) {
    return data;
  }

  return data.filter((row) => {
    if (parsed.logic === 'OR') {
      // At least one filter must match
      return parsed.filters.some((filter) => {
        const value = row[filter.field];
        return matchesCondition(value, filter);
      });
    } else {
      // All filters must match (AND)
      return parsed.filters.every((filter) => {
        const value = row[filter.field];
        return matchesCondition(value, filter);
      });
    }
  });
};

/**
 * Apply text search to data
 */
export const applyTextSearch = (
  data: Record<string, any>[],
  searchTerm: string,
  searchFields?: string[]
): Record<string, any>[] => {
  if (!searchTerm.trim()) {
    return data;
  }

  const lowerSearch = searchTerm.toLowerCase();

  return data.filter((row) => {
    // If searchFields specified, search only those fields
    if (searchFields && searchFields.length > 0) {
      return searchFields.some((field) => {
        const value = row[field];
        return value && String(value).toLowerCase().includes(lowerSearch);
      });
    }

    // Search all fields
    return Object.values(row).some(
      (value) =>
        value &&
        String(value).toLowerCase().includes(lowerSearch)
    );
  });
};

/**
 * Sort data by field
 */
export const sortData = (
  data: Record<string, any>[],
  sortBy: string,
  sortOrder: 'asc' | 'desc' = 'asc'
): Record<string, any>[] => {
  const sorted = [...data].sort((a, b) => {
    const aVal = a[sortBy];
    const bVal = b[sortBy];

    // Handle null/undefined
    if (aVal == null && bVal == null) return 0;
    if (aVal == null) return 1;
    if (bVal == null) return -1;

    // Compare values
    if (typeof aVal === 'string') {
      return sortOrder === 'asc'
        ? aVal.localeCompare(bVal)
        : bVal.localeCompare(aVal);
    }

    if (typeof aVal === 'number') {
      return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
    }

    // Fallback
    return String(aVal).localeCompare(String(bVal)) * (sortOrder === 'asc' ? 1 : -1);
  });

  return sorted;
};

/**
 * Paginate data
 */
export const paginateData = (
  data: any[],
  page: number,
  pageSize: number
): {
  data: any[];
  total: number;
  page: number;
  pageSize: number;
} => {
  const startIdx = page * pageSize;
  const endIdx = startIdx + pageSize;

  return {
    data: data.slice(startIdx, endIdx),
    total: data.length,
    page,
    pageSize,
  };
};

/**
 * Get unique values for a field (useful for filter presets)
 */
export const getUniqueValues = (
  data: Record<string, any>[],
  field: string
): any[] => {
  const values = new Set<any>();

  data.forEach((row) => {
    const value = row[field];
    if (value != null) {
      values.add(value);
    }
  });

  return Array.from(values).sort((a, b) => {
    if (typeof a === 'string') return a.localeCompare(b);
    return a - b;
  });
};

/**
 * Create a preset filter suggestion based on common patterns
 */
export const suggestFilters = (
  data: Record<string, any>[],
  field: string
): Array<{ label: string; query: string }> => {
  const values = getUniqueValues(data, field);
  
  return values.slice(0, 5).map((value) => ({
    label: `${field} = ${value}`,
    query: `${field} = '${value}'`,
  }));
};
