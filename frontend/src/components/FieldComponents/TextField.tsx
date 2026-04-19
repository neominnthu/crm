import React from 'react';
import { TextField as MuiTextField, TextFieldProps as MuiTextFieldProps } from '@mui/material';
import { FieldMetadata } from '../SchemaFormRenderer';

interface TextFieldProps {
  field: FieldMetadata;
  value: any;
  error?: string;
  onChange: (value: any) => void;
  onBlur: () => void;
  disabled?: boolean;
  readOnly?: boolean;
}

export const TextField: React.FC<TextFieldProps> = ({
  field,
  value,
  error,
  onChange,
  onBlur,
  disabled,
  readOnly,
}) => {
  const getInputType = (): MuiTextFieldProps['type'] => {
    if (field.name?.includes('email')) return 'email';
    if (field.name?.includes('password')) return 'password';
    if (field.name?.includes('phone') || field.name?.includes('phone_number')) return 'tel';
    if (field.name?.includes('url') || field.name?.includes('website')) return 'url';
    return 'text';
  };

  const formatLabel = (name: string): string => {
    return name
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  };

  return (
    <MuiTextField
      fullWidth
      label={formatLabel(field.name)}
      type={getInputType()}
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      disabled={disabled || readOnly}
      error={!!error}
      helperText={error}
      required={field.required}
      multiline={field.name?.includes('description') || field.name?.includes('notes')}
      rows={field.name?.includes('description') ? 4 : 1}
      placeholder={field.name?.includes('email') ? 'user@example.com' : undefined}
      margin="normal"
    />
  );
};
