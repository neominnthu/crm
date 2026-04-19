import React from 'react';
import { TextField } from '@mui/material';
import { FieldMetadata } from '../SchemaFormRenderer';

interface NumberFieldProps {
  field: FieldMetadata;
  value: any;
  error?: string;
  onChange: (value: any) => void;
  onBlur: () => void;
  disabled?: boolean;
  readOnly?: boolean;
}

export const NumberField: React.FC<NumberFieldProps> = ({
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val === '' || val === '-') {
      onChange(val);
    } else {
      const num = field.validationRules?.decimals ? parseFloat(val) : parseInt(val, 10);
      if (!isNaN(num)) {
        onChange(num);
      }
    }
  };

  const min = field.validationRules?.min;
  const max = field.validationRules?.max;
  const step = field.validationRules?.decimals ? '0.01' : '1';

  return (
    <TextField
      fullWidth
      label={formatLabel(field.name)}
      type="number"
      value={value ?? ''}
      onChange={handleChange}
      onBlur={onBlur}
      disabled={disabled || readOnly}
      error={!!error}
      helperText={error}
      required={field.required}
      inputProps={{
        min,
        max,
        step,
      }}
      margin="normal"
    />
  );
};
