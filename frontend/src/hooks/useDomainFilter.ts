import { useMemo } from 'react';

export interface DomainFilter {
  field: string;
  operator: 'eq' | 'neq' | 'gt' | 'lt' | 'gte' | 'lte' | 'in' | 'contains' | 'startswith';
  value: any;
}

export interface ParsedDomain {
  filters: DomainFilter[];
  logic: 'AND' | 'OR';
  error?: string;
}

/**
 * Parse domain filter syntax: "amount > 10000 AND status = 'lead' OR priority = 'high'"
 */
export const useDomainFilter = (domainString?: string): ParsedDomain => {
  return useMemo(() => {
    if (!domainString || !domainString.trim()) {
      return { filters: [], logic: 'AND' };
    }

    try {
      const filters: DomainFilter[] = [];
      const logic = domainString.includes(' OR ') ? 'OR' : 'AND';

      // Split by AND or OR
      const parts = domainString.split(/ (AND|OR) /i);

      for (let i = 0; i < parts.length; i += 2) {
        const part = parts[i].trim();
        if (!part) continue;

        // Parse filter: "field operator value"
        const match = part.match(/^(\w+)\s*(=|!=|>|<|>=|<=|in|contains|startswith)\s*(.+)$/i);
        if (!match) {
          return {
            filters: [],
            logic: 'AND',
            error: `Invalid filter syntax: "${part}"`,
          };
        }

        const [, field, op, valueStr] = match;
        let value: any = valueStr.trim();

        // Parse value
        if (value.startsWith("'") && value.endsWith("'")) {
          value = value.slice(1, -1);
        } else if (value.startsWith('"') && value.endsWith('"')) {
          value = value.slice(1, -1);
        } else if (!isNaN(Number(value))) {
          value = Number(value);
        } else if (value.toLowerCase() === 'true') {
          value = true;
        } else if (value.toLowerCase() === 'false') {
          value = false;
        }

        // Map operators
        const operatorMap: Record<string, DomainFilter['operator']> = {
          '=': 'eq',
          '!=': 'neq',
          '>': 'gt',
          '<': 'lt',
          '>=': 'gte',
          '<=': 'lte',
          'in': 'in',
          'contains': 'contains',
          'startswith': 'startswith',
        };

        const operator = operatorMap[op.toLowerCase()] || 'eq';

        filters.push({
          field,
          operator,
          value,
        });
      }

      return { filters, logic };
    } catch (err) {
      return {
        filters: [],
        logic: 'AND',
        error: 'Failed to parse domain filter',
      };
    }
  }, [domainString]);
};
