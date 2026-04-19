import React from 'react';
import {
  Box,
  Button,
  FormControlLabel,
  Switch,
  TextField,
} from '@mui/material';

export interface FieldDefinition {
  id: string;
  name: string;
  type: string;
  required: boolean;
  displayOrder: number;
}

interface EntityFormProps {
  fields: FieldDefinition[];
  onSubmit: (values: Record<string, any>) => void;
  initialValues?: Record<string, any>;
}

const fieldLabel = (name: string) => name.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());

const EntityForm: React.FC<EntityFormProps> = ({ fields, onSubmit, initialValues = {} }) => {
  const [values, setValues] = React.useState<Record<string, any>>(initialValues);

  const handleChange = (name: string, value: any) => {
    setValues((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = () => {
    onSubmit(values);
  };

  return (
    <Box component="form" noValidate autoComplete="off" sx={{ display: 'grid', gap: 16, mt: 3 }}>
      {fields.map((field) => {
        const fieldValue = values[field.name] ?? '';

        switch (field.type) {
          case 'boolean':
            return (
              <FormControlLabel
                key={field.id}
                control={
                  <Switch
                    checked={Boolean(fieldValue)}
                    onChange={(event) => handleChange(field.name, event.target.checked)}
                  />
                }
                label={fieldLabel(field.name)}
              />
            );
          case 'number':
            return (
              <TextField
                key={field.id}
                label={fieldLabel(field.name)}
                type="number"
                required={field.required}
                value={fieldValue}
                onChange={(event) => handleChange(field.name, Number(event.target.value))}
              />
            );
          case 'date':
            return (
              <TextField
                key={field.id}
                label={fieldLabel(field.name)}
                type="date"
                required={field.required}
                value={fieldValue}
                InputLabelProps={{ shrink: true }}
                onChange={(event) => handleChange(field.name, event.target.value)}
              />
            );
          case 'jsonb':
            return (
              <TextField
                key={field.id}
                label={fieldLabel(field.name)}
                multiline
                minRows={3}
                required={field.required}
                value={fieldValue}
                onChange={(event) => handleChange(field.name, event.target.value)}
              />
            );
          default:
            return (
              <TextField
                key={field.id}
                label={fieldLabel(field.name)}
                required={field.required}
                value={fieldValue}
                onChange={(event) => handleChange(field.name, event.target.value)}
              />
            );
        }
      })}

      <Button variant="contained" color="primary" onClick={handleSubmit}>
        Save
      </Button>
    </Box>
  );
};

export default EntityForm;
