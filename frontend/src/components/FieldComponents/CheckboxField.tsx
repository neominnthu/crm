import React from 'react';
import {
  FormControlLabel,
  Checkbox,
  FormGroup,
  FormHelperText,
  FormControl,
} from '@mui/material';
import { FieldMetadata } from '../SchemaFormRenderer';

interface CheckboxFieldProps {
  field: FieldMetadata;
  value: any;
  error?: string;
  onChange: (value: any) => void;
  disabled?: boolean;
  readOnly?: boolean;
}

export const CheckboxField: React.FC<CheckboxFieldProps> = ({
  field,
  value,
  error,
  onChange,
  disabled,
  readOnly,
}) => {
  const formatLabel = (name: string): string => {
    return name
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  };

  // Handle single checkbox (boolean) or multi-select (array)
  if (field.type === 'boolean' || !field.enumValues) {
    return (
      <FormControl error={!!error} margin="normal">
        <FormControlLabel
          control={
            <Checkbox
              checked={Boolean(value)}
              onChange={(e) => onChange(e.target.checked)}
              disabled={disabled || readOnly}
              required={field.required}
            />
          }
          label={formatLabel(field.name)}
        />
        {error && <FormHelperText>{error}</FormHelperText>}
      </FormControl>
    );
  }

  // Multi-select checkboxes
  const selectedValues = Array.isArray(value) ? value : [];

  const handleChange = (optValue: string) => {
    if (selectedValues.includes(optValue)) {
      onChange(selectedValues.filter((v) => v !== optValue));
    } else {
      onChange([...selectedValues, optValue]);
    }
  };

  return (
    <FormControl error={!!error} margin="normal">
      <FormGroup>
        <label style={{ marginBottom: 8, fontWeight: 500 }}>{formatLabel(field.name)}</label>
        {field.enumValues?.map((opt) => (
          <FormControlLabel
            key={opt}
            control={
              <Checkbox
                checked={selectedValues.includes(opt)}
                onChange={() => handleChange(opt)}
                disabled={disabled || readOnly}
              />
            }
            label={opt}
          />
        ))}
      </FormGroup>
      {error && <FormHelperText>{error}</FormHelperText>}
    </FormControl>
  );
};
