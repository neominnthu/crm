// File: frontend/src/components/Studio/FieldManager.tsx
// Purpose: Manage entity fields (add, edit, remove)
//
// Features:
// - Add new fields with type selection
// - Edit field properties
// - Remove fields
// - Drag-and-drop reordering (TODO)
// - Field type validation

import React, { useState } from 'react';
import {
  Box,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Checkbox,
  Typography,
  IconButton,
  Alert,
  Stack,
} from '@mui/material';
import {
  Delete as DeleteIcon,
  Edit as EditIcon,
  Add as AddIcon,
} from '@mui/icons-material';

interface Field {
  id?: string;
  name: string;
  label: string;
  type: string;
  required?: boolean;
  readonly?: boolean;
  helpText?: string;
  placeholder?: string;
}

interface Entity {
  fields?: any[];
}

interface FieldManagerProps {
  entity: Entity;
  entityType: string;
  onAddField: (entityType: string, fieldDto: any) => Promise<void>;
  onUpdateField: (entityType: string, fieldName: string, fieldDto: any) => Promise<void>;
  onRemoveField: (entityType: string, fieldName: string) => Promise<void>;
}

const FIELD_TYPES = [
  'text',
  'email',
  'number',
  'decimal',
  'boolean',
  'date',
  'datetime',
  'selection',
  'relationship',
  'many2many',
  'json',
];

export const FieldManager: React.FC<FieldManagerProps> = ({
  entity,
  entityType,
  onAddField,
  onUpdateField,
  onRemoveField,
}) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingField, setEditingField] = useState<Field | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [fieldName, setFieldName] = useState('');
  const [fieldLabel, setFieldLabel] = useState('');
  const [fieldType, setFieldType] = useState('text');
  const [required, setRequired] = useState(false);
  const [readonly, setReadonly] = useState(false);
  const [helpText, setHelpText] = useState('');
  const [placeholder, setPlaceholder] = useState('');

  const fields = entity.fields || [];

  const handleOpenDialog = (field?: Field) => {
    if (field) {
      setEditingField(field);
      setFieldName(field.name);
      setFieldLabel(field.label);
      setFieldType(field.type);
      setRequired(field.required || false);
      setReadonly(field.readonly || false);
      setHelpText(field.helpText || '');
      setPlaceholder(field.placeholder || '');
    } else {
      setEditingField(null);
      setFieldName('');
      setFieldLabel('');
      setFieldType('text');
      setRequired(false);
      setReadonly(false);
      setHelpText('');
      setPlaceholder('');
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingField(null);
    setError(null);
  };

  const handleSaveField = async () => {
    if (!fieldName || !fieldLabel) {
      setError('Field name and label are required');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const fieldDto = {
        label: fieldLabel,
        type: fieldType,
        required,
        readonly,
        helpText,
        placeholder,
      };

      if (editingField) {
        await onUpdateField(entityType, fieldName, fieldDto);
      } else {
        await onAddField(entityType, {
          name: fieldName,
          ...fieldDto,
        });
      }

      handleCloseDialog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save field');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteField = async (fieldName: string) => {
    if (!window.confirm(`Delete field '${fieldName}'?`)) return;

    setLoading(true);
    try {
      await onRemoveField(entityType, fieldName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete field');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6">
          Fields ({fields.length})
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
        >
          Add Field
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer>
        <Table>
          <TableHead>
            <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
              <TableCell><strong>Name</strong></TableCell>
              <TableCell><strong>Label</strong></TableCell>
              <TableCell><strong>Type</strong></TableCell>
              <TableCell align="center"><strong>Required</strong></TableCell>
              <TableCell align="center"><strong>Read-only</strong></TableCell>
              <TableCell align="right"><strong>Actions</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {fields.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center">
                  No fields yet. Click "Add Field" to create one.
                </TableCell>
              </TableRow>
            ) : (
              fields.map((field) => (
                <TableRow key={field.name}>
                  <TableCell>{field.name}</TableCell>
                  <TableCell>{field.label}</TableCell>
                  <TableCell>
                    <Typography variant="caption" sx={{ backgroundColor: '#f0f0f0', p: 1, borderRadius: 1 }}>
                      {field.type}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">
                    {field.required ? '✓' : ''}
                  </TableCell>
                  <TableCell align="center">
                    {field.readonly ? '✓' : ''}
                  </TableCell>
                  <TableCell align="right">
                    <IconButton
                      size="small"
                      onClick={() => handleOpenDialog(field)}
                      disabled={loading}
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleDeleteField(field.name)}
                      disabled={loading}
                      color="error"
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Field Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingField ? `Edit Field: ${editingField.name}` : 'Create New Field'}
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}

            <TextField
              label="Field Name"
              fullWidth
              value={fieldName}
              onChange={(e) => setFieldName(e.target.value)}
              disabled={!!editingField}
              placeholder="e.g., customer_name"
              helperText="Lowercase letters, numbers, and underscores"
            />

            <TextField
              label="Display Label"
              fullWidth
              value={fieldLabel}
              onChange={(e) => setFieldLabel(e.target.value)}
              placeholder="e.g., Customer Name"
            />

            <FormControl fullWidth>
              <InputLabel>Field Type</InputLabel>
              <Select
                value={fieldType}
                onChange={(e) => setFieldType(e.target.value)}
                label="Field Type"
              >
                {FIELD_TYPES.map((type) => (
                  <MenuItem key={type} value={type}>
                    {type}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              label="Placeholder"
              fullWidth
              value={placeholder}
              onChange={(e) => setPlaceholder(e.target.value)}
            />

            <TextField
              label="Help Text"
              fullWidth
              multiline
              rows={2}
              value={helpText}
              onChange={(e) => setHelpText(e.target.value)}
            />

            <FormControlLabel
              control={
                <Checkbox
                  checked={required}
                  onChange={(e) => setRequired(e.target.checked)}
                />
              }
              label="Required"
            />

            <FormControlLabel
              control={
                <Checkbox
                  checked={readonly}
                  onChange={(e) => setReadonly(e.target.checked)}
                />
              }
              label="Read-only"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSaveField}
            disabled={loading}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};