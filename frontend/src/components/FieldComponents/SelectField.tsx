import React from 'react';
import {
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormHelperText,
} from '@mui/material';
import { FieldMetadata } from '../SchemaFormRenderer';

interface SelectFieldProps {
  field: FieldMetadata;
  value: any;
  error?: string;
  onChange: (value: any) => void;
  onBlur: () => void;
  disabled?: boolean;
  readOnly?: boolean;
}

export const SelectField: React.FC<SelectFieldProps> = ({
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

  const options = field.enumValues || [];

  return (
    <FormControl fullWidth margin="normal" error={!!error} disabled={disabled || readOnly}>
      <InputLabel>{formatLabel(field.name)}</InputLabel>
      <Select
        label={formatLabel(field.name)}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        required={field.required}
      >
        {!field.required && <MenuItem value="">-- Select --</MenuItem>}
        {options.map((opt) => (
          <MenuItem key={opt} value={opt}>
            {opt}
          </MenuItem>
        ))}
      </Select>
      {error && <FormHelperText>{error}</FormHelperText>}
    </FormControl>
  );
};
