import React, { useMemo } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  FormControl,
  FormControlLabel,
  FormHelperText,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { useFormState } from '../hooks/useFormState';

export interface FieldMetadata {
  id: string;
  name: string;
  type: 'string' | 'text' | 'email' | 'phone' | 'url' | 'number' | 'integer' | 'decimal' | 'boolean' | 'date' | 'time' | 'datetime' | 'timestamp' | 'enum' | 'select' | 'multiselect' | 'relation' | 'file' | 'rich_text' | 'markdown' | 'jsonb' | 'array';
  required: boolean;
  defaultValue?: any;
  validationRules?: Record<string, any>;
  displayOrder: number;
  enumValues?: string[];
  targetEntity?: string;
  label?: string;
}

export interface EntityMetadata {
  id: string;
  name: string;
  description?: string;
  fields: FieldMetadata[];
  relationships?: any[];
}

interface SchemaFormRendererProps {
  metadata: EntityMetadata;
  initialData?: Record<string, any>;
  onSubmit: (data: Record<string, any>) => Promise<void> | void;
  isLoading?: boolean;
  submitLabel?: string;
  onCancel?: () => void;
  readOnly?: boolean;
}

const formatFieldLabel = (name: string): string => {
  return name
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
};

export const SchemaFormRenderer: React.FC<SchemaFormRendererProps> = ({
  metadata,
  initialData = {},
  onSubmit,
  isLoading = false,
  submitLabel = 'Save',
  onCancel,
  readOnly = false,
}) => {
  const form = useFormState(initialData);
  const [isSubmittingForm, setIsSubmittingForm] = React.useState(false);

  // Sort fields by displayOrder
  const sortedFields = useMemo(
    () => [...metadata.fields].sort((a, b) => a.displayOrder - b.displayOrder),
    [metadata.fields],
  );

  const handleSubmit = async () => {
    try {
      setIsSubmittingForm(true);
      form.setSubmitting(true);

      // Validate all required fields
      let hasErrors = false;
      const newErrors: Record<string, any> = {};

      for (const field of sortedFields) {
        if (field.required && !form.values[field.name]) {
          newErrors[field.name] = {
            message: `${formatFieldLabel(field.name)} is required`,
          };
          hasErrors = true;
        }
      }

      if (hasErrors) {
        form.setErrors(newErrors);
        return;
      }

      await onSubmit(form.values);
      form.resetForm(form.values); // Keep current values after successful submit
    } catch (_error) {
      // Error handled by form state
    } finally {
      setIsSubmittingForm(false);
      form.setSubmitting(false);
    }
  };

  const renderField = (field: FieldMetadata) => {
    const fieldProps = form.getFieldProps(field.name);
    const isFieldReadOnly = readOnly || isLoading || isSubmittingForm;

    switch (field.type) {
      case 'boolean':
        return (
          <FormControlLabel
            key={field.id}
            control={
              <Switch
                {...fieldProps}
                disabled={isFieldReadOnly}
                onChange={(e) => fieldProps.onChange(e.target.checked)}
                checked={Boolean(fieldProps.value)}
              />
            }
            label={formatFieldLabel(field.name)}
          />
        );

      case 'number':
        return (
          <TextField
            key={field.id}
            {...fieldProps}
            label={formatFieldLabel(field.name)}
            type="number"
            fullWidth
            disabled={isFieldReadOnly}
            required={field.required}
            variant="outlined"
            onChange={(e) => fieldProps.onChange(Number(e.target.value) || '')}
            inputProps={{
              min: field.validationRules?.min,
              max: field.validationRules?.max,
              step: field.validationRules?.step || 1,
            }}
          />
        );

      case 'date':
        return (
          <TextField
            key={field.id}
            {...fieldProps}
            label={formatFieldLabel(field.name)}
            type="date"
            fullWidth
            disabled={isFieldReadOnly}
            required={field.required}
            variant="outlined"
            InputLabelProps={{ shrink: true }}
          />
        );

      case 'enum':
        return (
          <FormControl key={field.id} fullWidth disabled={isFieldReadOnly} required={field.required}>
            <InputLabel>{formatFieldLabel(field.name)}</InputLabel>
            <Select
              {...fieldProps}
              label={formatFieldLabel(field.name)}
            >
              <MenuItem value="">-- Select --</MenuItem>
              {field.enumValues?.map((value) => (
                <MenuItem key={value} value={value}>
                  {value}
                </MenuItem>
              ))}
            </Select>
            {fieldProps.error && (
              <FormHelperText error>{fieldProps.helperText}</FormHelperText>
            )}
          </FormControl>
        );

      case 'jsonb':
        return (
          <TextField
            key={field.id}
            {...fieldProps}
            label={formatFieldLabel(field.name)}
            multiline
            minRows={4}
            fullWidth
            disabled={isFieldReadOnly}
            required={field.required}
            variant="outlined"
            placeholder='{"key": "value"}'
          />
        );

      case 'relation':
        return (
          <FormControl key={field.id} fullWidth disabled={isFieldReadOnly} required={field.required}>
            <InputLabel>{formatFieldLabel(field.name)}</InputLabel>
            <Select
              {...fieldProps}
              label={formatFieldLabel(field.name)}
            >
              <MenuItem value="">-- Select --</MenuItem>
              {/* Related entities would be fetched and populated here */}
            </Select>
            {fieldProps.error && (
              <FormHelperText error>{fieldProps.helperText}</FormHelperText>
            )}
          </FormControl>
        );

      case 'string':
      default:
        return (
          <TextField
            key={field.id}
            {...fieldProps}
            label={formatFieldLabel(field.name)}
            fullWidth
            disabled={isFieldReadOnly}
            required={field.required}
            variant="outlined"
            multiline={field.validationRules?.multiline}
            minRows={field.validationRules?.multiline ? 3 : 1}
            type={field.name.toLowerCase().includes('email') ? 'email' : 'text'}
            inputProps={{
              minLength: field.validationRules?.min_length,
              maxLength: field.validationRules?.max_length,
              pattern: field.validationRules?.pattern,
            }}
          />
        );
    }
  };

  return (
    <Box component="form" noValidate autoComplete="off" sx={{ display: 'grid', gap: 2 }}>
      {/* Form Header */}
      {metadata.description && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {metadata.description}
        </Typography>
      )}

      {/* Form Fields */}
      <Stack spacing={2}>
        {sortedFields.length > 0 ? (
          sortedFields.map((field) => renderField(field))
        ) : (
          <Typography color="text.secondary">No fields available</Typography>
        )}
      </Stack>

      {/* Form Actions */}
      <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
        <Button
          variant="contained"
          color="primary"
          onClick={handleSubmit}
          disabled={isLoading || isSubmittingForm || readOnly}
        >
          {isSubmittingForm ? (
            <>
              <CircularProgress size={20} sx={{ mr: 1 }} />
              Saving...
            </>
          ) : (
            submitLabel
          )}
        </Button>

        {onCancel && (
          <Button
            variant="outlined"
            onClick={onCancel}
            disabled={isLoading || isSubmittingForm}
          >
            Cancel
          </Button>
        )}
      </Stack>

      {/* Display Errors Summary */}
      {form.hasErrors && (
        <Box sx={{ mt: 2, p: 2, bgcolor: 'error.light', borderRadius: 1 }}>
          <Typography variant="subtitle2" color="error.main">
            Please fix the following errors:
          </Typography>
          <Stack component="ul" sx={{ pl: 2 }}>
            {Object.entries(form.errors).map(([field, error]) => (
              <Typography key={field} component="li" variant="body2" color="error">
                {formatFieldLabel(field)}: {typeof error === 'string' ? error : error.message}
              </Typography>
            ))}
          </Stack>
        </Box>
      )}
    </Box>
  );
};

export default SchemaFormRenderer;
