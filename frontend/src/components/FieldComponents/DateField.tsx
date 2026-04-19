import React from 'react';
import { TextField } from '@mui/material';
import { FieldMetadata } from '../SchemaFormRenderer';

interface DateFieldProps {
  field: FieldMetadata;
  value: any;
  error?: string;
  onChange: (value: any) => void;
  onBlur: () => void;
  disabled?: boolean;
  readOnly?: boolean;
}

export const DateField: React.FC<DateFieldProps> = ({
  field,
  value,
  error,
  onChange,
  onBlur,
  disabled,
  readOnly,
}) => {
  const formatLabel = (name: string): string => {
    return name
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  };

  const getInputType = () => {
    if (field.type === 'datetime' || field.type === 'timestamp' || field.type === 'time') {
      if (field.type === 'time') return 'time';
      if (field.type === 'datetime' || field.type === 'timestamp') return 'datetime-local';
    }
    return 'date';
  };

  const formatValue = (val: any): string => {
    if (!val) return '';
    if (typeof val === 'string') return val;
    if (val instanceof Date) {
      if (field.type === 'time') {
        return val.toTimeString().slice(0, 5);
      }
      if (field.type === 'datetime' || field.type === 'timestamp') {
        return val.toISOString().slice(0, 16);
      }
      return val.toISOString().slice(0, 10);
    }
    return '';
  };

  return (
    <TextField
      fullWidth
      label={formatLabel(field.name)}
      type={getInputType()}
      value={formatValue(value)}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      disabled={disabled || readOnly}
      error={!!error}
      helperText={error}
      required={field.required}
      InputLabelProps={{
        shrink: true,
      }}
      margin="normal"
    />
  );
};
