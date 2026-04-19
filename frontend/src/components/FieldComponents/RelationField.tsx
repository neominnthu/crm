import React, { useState, useMemo } from 'react';
import {
  Autocomplete,
  TextField,
  CircularProgress,
} from '@mui/material';
import { FieldMetadata } from '../SchemaFormRenderer';
import { entities } from '../../services/api';

interface RelationFieldProps {
  field: FieldMetadata;
  value: any;
  error?: string;
  onChange: (value: any) => void;
  onBlur: () => void;
  disabled?: boolean;
  readOnly?: boolean;
}

interface OptionType {
  id: string;
  label: string;
}

export const RelationField: React.FC<RelationFieldProps> = ({
  field,
  value,
  error,
  onChange,
  onBlur,
  disabled,
  readOnly,
}) => {
  const [options, setOptions] = useState<OptionType[]>([]);
  const [loading, setLoading] = useState(false);
  const [inputValue, setInputValue] = useState('');

  const formatLabel = (name: string): string => {
    return name
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  };

  React.useEffect(() => {
    if (!inputValue || !field.targetEntity) {
      setOptions([]);
      return;
    }

    setLoading(true);
    entities
      .search(field.targetEntity, inputValue)
      .then((response) => {
        const records = response.data?.data || [];
        setOptions(
          records.map((record: any) => ({
            id: record.id,
            label: record.name || record.email || record.title || record.id,
          }))
        );
      })
      .catch(() => setOptions([]))
      .finally(() => setLoading(false));
  }, [inputValue, field.targetEntity]);

  const selectedOption = useMemo(() => {
    if (!value) return null;
    return options.find((opt) => opt.id === value);
  }, [value, options]);

  return (
    <Autocomplete
      fullWidth
      options={options}
      getOptionLabel={(option) => (typeof option === 'string' ? option : option.label)}
      value={selectedOption}
      onChange={(_, newValue) => {
        onChange(newValue?.id || null);
      }}
      inputValue={inputValue}
      onInputChange={(_, newInputValue) => {
        setInputValue(newInputValue);
      }}
      onBlur={onBlur}
      loading={loading}
      disabled={disabled || readOnly}
      noOptionsText={inputValue ? 'No matches found' : 'Start typing to search'}
      renderInput={(params) => (
        <TextField
          {...params}
          label={formatLabel(field.name)}
          error={!!error}
          helperText={error}
          required={field.required}
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {loading ? <CircularProgress color="inherit" size={20} /> : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
          margin="normal"
        />
      )}
    />
  );
};
