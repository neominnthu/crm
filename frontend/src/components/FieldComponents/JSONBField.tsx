import React, { useState } from 'react';
import {
  Button,
  TextField,
  Stack,
  FormControl,
  FormHelperText,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import { FieldMetadata } from '../SchemaFormRenderer';

interface JSONBFieldProps {
  field: FieldMetadata;
  value: any;
  error?: string;
  onChange: (value: any) => void;
  disabled?: boolean;
  readOnly?: boolean;
}

export const JSONBField: React.FC<JSONBFieldProps> = ({
  field,
  value,
  error,
  onChange,
  disabled,
  readOnly,
}) => {
  const [openDialog, setOpenDialog] = useState(false);
  const [jsonText, setJsonText] = useState(JSON.stringify(value || {}, null, 2));
  const [parseError, setParseError] = useState<string | null>(null);

  const formatLabel = (name: string): string => {
    return name
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  };

  const handleOpenDialog = () => {
    setJsonText(JSON.stringify(value || {}, null, 2));
    setParseError(null);
    setOpenDialog(true);
  };

  const handleSave = () => {
    try {
      const parsed = JSON.parse(jsonText);
      onChange(parsed);
      setOpenDialog(false);
      setParseError(null);
    } catch (e) {
      setParseError((e as Error).message);
    }
  };

  const handleAddKeyValue = () => {
    const newObj = { ...value, new_key: '' };
    onChange(newObj);
  };

  const handleUpdateKey = (oldKey: string, newKey: string, newValue: any) => {
    const newObj = { ...value };
    delete newObj[oldKey];
    newObj[newKey] = newValue;
    onChange(newObj);
  };

  const handleDeleteKey = (key: string) => {
    const newObj = { ...value };
    delete newObj[key];
    onChange(newObj);
  };

  const displayValue = value && typeof value === 'object' ? value : {};

  return (
    <FormControl fullWidth error={!!error} margin="normal">
      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        {formatLabel(field.name)} {field.required && '*'}
      </Typography>

      <Stack spacing={1}>
        {Object.entries(displayValue).map(([key, val]) => (
          <Stack key={key} direction="row" spacing={1} alignItems="center">
            <TextField
              size="small"
              label="Key"
              value={key}
              onChange={(e) => handleUpdateKey(key, e.target.value, val)}
              disabled={disabled || readOnly}
              sx={{ width: 150 }}
            />
            <TextField
              size="small"
              label="Value"
              value={typeof val === 'string' ? val : JSON.stringify(val)}
              onChange={(e) => handleUpdateKey(key, key, e.target.value)}
              disabled={disabled || readOnly}
              sx={{ flex: 1 }}
            />
            <Button
              size="small"
              startIcon={<DeleteIcon />}
              onClick={() => handleDeleteKey(key)}
              disabled={disabled || readOnly}
              variant="outlined"
              color="error"
            >
              Delete
            </Button>
          </Stack>
        ))}

        <Button
          size="small"
          startIcon={<AddIcon />}
          onClick={handleAddKeyValue}
          disabled={disabled || readOnly}
        >
          Add Key-Value
        </Button>

        <Button
          size="small"
          variant="outlined"
          onClick={handleOpenDialog}
          disabled={disabled || readOnly}
        >
          Edit as JSON
        </Button>
      </Stack>

      {error && <FormHelperText>{error}</FormHelperText>}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit JSON</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            multiline
            rows={10}
            value={jsonText}
            onChange={(e) => {
              setJsonText(e.target.value);
              setParseError(null);
            }}
            margin="normal"
            variant="outlined"
            error={!!parseError}
            helperText={parseError}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
          <Button onClick={handleSave} variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </FormControl>
  );
};
