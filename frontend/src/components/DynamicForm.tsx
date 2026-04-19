import React, { useMemo, useState, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Alert,
  LinearProgress,
} from '@mui/material';
import { useFormState } from '../hooks/useFormState';
import { useFormSchema } from '../hooks/useFormSchema';
import { FormSchemaValidator } from '../validation/schema-validator';
import {
  TextField,
  NumberField,
  DateField,
  SelectField,
  CheckboxField,
  RelationField,
  FileUploadField,
  RichTextField,
  JSONBField,
} from './FieldComponents';
import { entities } from '../services/api';

export interface DynamicFormProps {
  entityType: string;
  entityId?: string; // For edit mode
  viewName?: string;
  onSubmit?: (data: Record<string, any>) => Promise<void>;
  onCancel?: () => void;
  readOnly?: boolean;
  submitLabel?: string;
}

const FIELD_COMPONENTS: Record<string, React.ComponentType<any>> = {
  string: TextField,
  text: TextField,
  email: TextField,
  phone: TextField,
  url: TextField,
  number: NumberField,
  integer: NumberField,
  decimal: NumberField,
  date: DateField,
  time: DateField,
  datetime: DateField,
  timestamp: DateField,
  boolean: CheckboxField,
  enum: SelectField,
  select: SelectField,
  relation: RelationField,
  file: FileUploadField,
  rich_text: RichTextField,
  markdown: RichTextField,
  jsonb: JSONBField,
};

export const DynamicForm: React.FC<DynamicFormProps> = ({
  entityType,
  entityId,
  viewName,
  onSubmit: externalOnSubmit,
  onCancel,
  readOnly = false,
  submitLabel = 'Save',
}) => {
  const { metadata, loading: metadataLoading, error: metadataError } = useFormSchema(entityType, viewName);
  const [initialData, setInitialData] = useState<Record<string, any>>({});
  const [dataLoading, setDataLoading] = useState(!!entityId);
  const [unsavedChangesDialog, setUnsavedChangesDialog] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [fieldValidatingStates, setFieldValidatingStates] = useState<Record<string, boolean>>({});

  const draftKey = `form-draft:${entityType}:${entityId || 'new'}`;
  const form = useFormState({
    initialValues: initialData,
    draftKey,
  });

  // Load existing entity data
  useEffect(() => {
    if (!entityId) {
      setDataLoading(false);
      return;
    }

    const loadData = async () => {
      try {
        setDataLoading(true);
        const response = await entities.get(entityType, entityId);
        setInitialData(response.data);
        form.resetForm(response.data);
      } catch (err) {
        setValidationErrors({
          general: err instanceof Error ? err.message : 'Failed to load entity',
        });
      } finally {
        setDataLoading(false);
      }
    };

    loadData();
  }, [entityId, entityType, metadata]);

  // Build validation schema
  const validationSchema = useMemo(() => {
    if (!metadata) return null;
    return FormSchemaValidator.buildSchema(metadata);
  }, [metadata]);

  // Sort fields by displayOrder
  const sortedFields = useMemo(() => {
    if (!metadata) return [];
    return [...metadata.fields].sort((a, b) => a.displayOrder - b.displayOrder);
  }, [metadata]);

  // Evaluate field visibility (conditional rendering)
  const visibleFields = useMemo(() => {
    return sortedFields.filter((field) => {
      // If field has visibility rules, evaluate them
      if (field.validationRules?.visible_if) {
        try {
          // Simple evaluation: check if condition is met
          // Example: { field: 'status', equals: 'lead' }
          const rule = field.validationRules.visible_if;
          const fieldValue = form.values[rule.field];
          if (rule.equals !== undefined) {
            return fieldValue === rule.equals;
          }
          return true;
        } catch {
          return true;
        }
      }
      return true;
    });
  }, [sortedFields, form.values]);

  // Validate form
  const validateForm = async (): Promise<boolean> => {
    if (!validationSchema) return false;

    const result = await FormSchemaValidator.validateForm(form.values, validationSchema);
    setValidationErrors(result.errors);
    return result.valid;
  };

  // Validate single field
  const validateField = async (fieldName: string) => {
    if (!validationSchema) return;

    setFieldValidatingStates((prev) => ({ ...prev, [fieldName]: true }));

    try {
      const field = metadata?.fields.find((f) => f.name === fieldName);
      if (field) {
        const fieldSchema = FormSchemaValidator.buildSchema({
          ...metadata!,
          fields: [field],
        });
        const result = await FormSchemaValidator.validateField(fieldName, form.values[fieldName], fieldSchema);

        if (result.error) {
          setValidationErrors((prev) => ({ ...prev, [fieldName]: result.error || '' }));
        } else {
          setValidationErrors((prev) => {
            const next = { ...prev };
            delete next[fieldName];
            return next;
          });
        }
      }
    } finally {
      setFieldValidatingStates((prev) => ({ ...prev, [fieldName]: false }));
    }
  };

  // Handle submit
  const handleSubmit = async () => {
    const isValid = await validateForm();
    if (!isValid) return;

    try {
      form.setIsSubmitting(true);

      if (externalOnSubmit) {
        await externalOnSubmit(form.values);
      } else {
        // Default: POST/PUT to backend
        if (entityId) {
          await entities.update(entityType, entityId, form.values);
        } else {
          await entities.create(entityType, form.values);
        }
      }

      form.clearDraft();
      setValidationErrors({});
    } catch (err) {
      setValidationErrors({
        submit: err instanceof Error ? err.message : 'Submission failed',
      });
    } finally {
      form.setIsSubmitting(false);
    }
  };

  // Handle cancel with unsaved changes warning
  const handleCancel = () => {
    if (form.isDirty) {
      setUnsavedChangesDialog(true);
    } else if (onCancel) {
      onCancel();
    }
  };

  if (metadataLoading || dataLoading) {
    return (
      <Card>
        <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 6 }}>
          <CircularProgress />
        </CardContent>
      </Card>
    );
  }

  if (metadataError) {
    return (
      <Card>
        <CardContent>
          <Alert severity="error">Failed to load form: {metadataError}</Alert>
        </CardContent>
      </Card>
    );
  }

  if (!metadata) {
    return (
      <Card>
        <CardContent>
          <Alert severity="warning">No metadata found for {entityType}</Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader
          title={`${entityId ? 'Edit' : 'Create'} ${entityType}`}
          subheader={form.isDirty && !readOnly ? 'Unsaved changes' : undefined}
          subheaderTypographyProps={{ color: 'warning.main' }}
        />

        <CardContent>
          {form.isSubmitting && <LinearProgress sx={{ mb: 2 }} />}

          {validationErrors.submit && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {validationErrors.submit}
            </Alert>
          )}

          {validationErrors.general && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {validationErrors.general}
            </Alert>
          )}

          <Stack spacing={3}>
            {visibleFields.map((field) => {
              const FieldComponent = FIELD_COMPONENTS[field.type] || TextField;
              const fieldError = validationErrors[field.name];
              const isValidating = fieldValidatingStates[field.name];

              return (
                <Box key={field.id}>
                  <FieldComponent
                    field={field}
                    value={form.values[field.name]}
                    error={fieldError}
                    onChange={(value: any) => form.setFieldValue(field.name, value)}
                    onBlur={() => {
                      form.setFieldTouched(field.name);
                      validateField(field.name);
                    }}
                    disabled={readOnly || form.isSubmitting || isValidating}
                    readOnly={readOnly}
                  />
                  {isValidating && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                      <CircularProgress size={16} />
                      <span style={{ fontSize: 12, color: '#666' }}>Validating...</span>
                    </Box>
                  )}
                </Box>
              );
            })}
          </Stack>
        </CardContent>

        {!readOnly && (
          <Box sx={{ p: 2, display: 'flex', gap: 2, justifyContent: 'flex-end', borderTop: '1px solid #eee' }}>
            <Button onClick={handleCancel} disabled={form.isSubmitting}>
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleSubmit}
              disabled={readOnly || !form.isDirty || form.isSubmitting}
            >
              {submitLabel}
            </Button>
          </Box>
        )}
      </Card>

      <Dialog open={unsavedChangesDialog} onClose={() => setUnsavedChangesDialog(false)}>
        <DialogTitle>Unsaved Changes</DialogTitle>
        <DialogContent>Do you want to discard unsaved changes?</DialogContent>
        <DialogActions>
          <Button onClick={() => setUnsavedChangesDialog(false)}>Keep Editing</Button>
          <Button
            onClick={() => {
              form.clearDraft();
              setUnsavedChangesDialog(false);
              if (onCancel) onCancel();
            }}
            color="error"
          >
            Discard
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};
