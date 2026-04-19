/**
 * CSV Export Utility
 * Converts table data to CSV format with proper escaping and formatting
 */

export interface ExportOptions {
  filename?: string;
  headers?: string[];
  includeTimestamp?: boolean;
  delimiter?: string;
  quoteChar?: string;
}

/**
 * Escape CSV field value
 */
const escapeCSVField = (value: any, quoteChar = '"'): string => {
  if (value === null || value === undefined) {
    return '';
  }

  let stringValue = String(value);

  // If contains delimiter, newline, or quote, wrap in quotes
  if (stringValue.includes(',') || stringValue.includes('\n') || stringValue.includes(quoteChar)) {
    // Escape quotes by doubling them
    stringValue = stringValue.replace(/"/g, '""');
    return `${quoteChar}${stringValue}${quoteChar}`;
  }

  return stringValue;
};

/**
 * Convert objects array to CSV string
 */
export const convertToCSV = (
  data: Record<string, any>[],
  options: ExportOptions = {}
): string => {
  const { headers, delimiter = ',', quoteChar = '"' } = options;

  if (data.length === 0) {
    return '';
  }

  // Get all keys from first object if headers not provided
  const keys = headers || Object.keys(data[0]);

  // Build header row
  const headerRow = keys.map((key) => escapeCSVField(key, quoteChar)).join(delimiter);

  // Build data rows
  const dataRows = data.map((row) =>
    keys.map((key) => escapeCSVField(row[key], quoteChar)).join(delimiter)
  );

  return [headerRow, ...dataRows].join('\n');
};

/**
 * Export data to CSV file
 */
export const exportToCSV = (
  data: Record<string, any>[],
  options: ExportOptions = {}
): void => {
  const {
    filename = `export_${new Date().toISOString().split('T')[0]}.csv`,
    headers,
    delimiter = ',',
    quoteChar = '"',
  } = options;

  // Convert to CSV
  const csvContent = convertToCSV(data, { headers, delimiter, quoteChar });

  // Create blob
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

  // Create download link
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';

  // Trigger download
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Clean up
  URL.revokeObjectURL(url);
};

/**
 * Export data to JSON file
 */
export const exportToJSON = (
  data: Record<string, any>[],
  filename = `export_${new Date().toISOString().split('T')[0]}.json`
): void => {
  const jsonString = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });

  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
};

/**
 * Get visible fields/columns for export
 */
export const getExportableFields = (
  fields: Array<{ name: string; type?: string; label?: string }>,
  excludeFields: string[] = []
): Array<{ name: string; label: string }> => {
  return fields
    .filter((field) => !excludeFields.includes(field.name))
    .map((field) => ({
      name: field.name,
      label: field.label || field.name,
    }));
};
